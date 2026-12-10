import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { createClient } from '@/src/lib/supabase/server'
import type { ScanPagePayload } from '@/src/types/notes'

export const maxDuration = 60

const MAX_PAGES_PER_REQUEST = 10
const MAX_TOTAL_BASE64_CHARS = 20 * 1024 * 1024 // ~15MB decoded across batch
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function normalizeScannedHtml(rawHtml: string): string {
  let html = rawHtml.trim()

  // Strip accidental markdown code fences
  html = html
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  // Strip document-level wrappers and dangerous/executable blocks if emitted
  html = html
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|iframe|object|embed|link|meta|base)[^>]*\/?>/gi, '')
    .replace(/<\/?(?:html|body)[^>]*>/gi, '')

  // Strip inline event handlers and javascript:/vbscript: URIs
  html = html
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, '')

  // Normalize <h1> down to <h2> and strip <div>/<span> wrappers
  html = html
    .replace(/<h1(\b[^>]*)>/gi, '<h2$1>')
    .replace(/<\/h1>/gi, '</h2>')
    .replace(/<\/?(?:div|span)[^>]*>/gi, '')

  // Ensure table cells contain <p>...</p> for Tiptap TableKit compatibility
  html = html.replace(
    /<(td|th)(\b[^>]*)>([\s\S]*?)<\/\1>/gi,
    (_match, tag: string, attrs: string, inner: string) => {
      const trimmed = inner.trim()
      if (!trimmed) return `<${tag}${attrs}><p></p></${tag}>`
      if (/^<(?:p|ul|ol|blockquote|pre|h[23])\b/i.test(trimmed)) {
        return `<${tag}${attrs}>${trimmed}</${tag}>`
      }
      return `<${tag}${attrs}><p>${trimmed}</p></${tag}>`
    }
  )

  return html.trim()
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate user with Supabase
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // 2. Validate Gemini API key
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey || apiKey.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Missing GEMINI_API_KEY in environment variables. Please add your Google AI Studio API key to .env.',
        },
        { status: 500 }
      )
    }

    // 3. Parse incoming page/image payload
    const body = (await request.json()) as {
      pages?: ScanPagePayload[]
    }

    const pages = body?.pages
    if (!Array.isArray(pages) || pages.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No pages or images provided for scanning.' },
        { status: 400 }
      )
    }

    if (pages.length > MAX_PAGES_PER_REQUEST) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many pages in a single scan batch (max ${MAX_PAGES_PER_REQUEST}).`,
        },
        { status: 400 }
      )
    }

    // 4. Build multimodal parts for Gemini
    const ai = new GoogleGenAI({
      apiKey: apiKey.trim(),
      vertexai: false,
    })

    const contents: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `You are an expert OCR and document transcription assistant for a rich-text study note editor (Tiptap).
Extract all readable text accurately from the provided document pages or images in the exact order they are given.

Formatting rules:
- Output ONLY clean, semantic HTML suitable for direct insertion into a Tiptap editor. Do NOT include any conversational intro, commentary, or summary.
- Allowed HTML tags ONLY: <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <pre><code>, <hr>, <table>, <thead>, <tbody>, <tr>, <th>, <td>.
- Do NOT use <h1>, <div>, <span>, <br>, inline styles, or classes.
- Do NOT wrap the output in \`\`\`html or markdown code fences, and do NOT include <html>, <head>, or <body> tags.
- Inside <th> and <td> cells, wrap cell text in <p>...</p> (e.g. <td><p>Value</p></td>).
- Preserve headings, bulleted/numbered lists, tables, bold key terms, and paragraph breaks so the extracted text is well-structured and easy to study.
- If multiple pages/files are provided, flow the content naturally or separate distinct sections with <hr>.`,
      },
    ]

    let totalBase64Chars = 0
    let validPageCount = 0

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      if (!page?.base64Data || typeof page.base64Data !== 'string') continue

      // Strip data URL prefix if present (e.g., "data:image/jpeg;base64,...")
      const cleanBase64 = page.base64Data.includes(',')
        ? page.base64Data.split(',')[1]
        : page.base64Data

      if (!cleanBase64) continue

      const rawMime = (page.mimeType || 'image/jpeg').toLowerCase().trim()
      const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        return NextResponse.json(
          { success: false, error: `Unsupported image MIME type: ${mimeType}` },
          { status: 400 }
        )
      }

      totalBase64Chars += cleanBase64.length
      if (totalBase64Chars > MAX_TOTAL_BASE64_CHARS) {
        return NextResponse.json(
          {
            success: false,
            error: 'Scan batch payload is too large. Please scan fewer pages at once.',
          },
          { status: 413 }
        )
      }

      validPageCount += 1
      contents.push({
        text: `--- Source: ${page.sourceFileName || 'File'} (Page ${page.pageNumber || i + 1}) ---`,
      })
      contents.push({
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      })
    }

    if (validPageCount === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid image data provided for scanning.' },
        { status: 400 }
      )
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: {
        abortSignal: request.signal,
        thinkingConfig: {
          thinkingBudget: 0,
        },
        temperature: 0.1,
      },
    })

    const extractedHtml = normalizeScannedHtml(response.text || '')

    return NextResponse.json({
      success: true,
      html: extractedHtml,
    })
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      (err.name === 'AbortError' || request.signal.aborted)
    ) {
      return NextResponse.json(
        { success: false, error: 'Scan cancelled.' },
        { status: 499 }
      )
    }
    console.error('Error in AI note scan route:', err)
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to extract text from files with AI.',
      },
      { status: 500 }
    )
  }
}
