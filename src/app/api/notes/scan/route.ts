import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { createClient } from '@/src/lib/supabase/server'
import type { ScanPagePayload } from '@/src/types/notes'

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
- Output clean, semantic HTML suitable for direct insertion into a Tiptap editor.
- Allowed HTML tags ONLY: <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <pre><code>, <hr>, <table>, <thead>, <tbody>, <tr>, <th>, <td>.
- Do NOT wrap the output in \`\`\`html or markdown code fences, and do NOT include <html>, <head>, or <body> tags.
- Preserve headings, bulleted/numbered lists, tables, bold key terms, and paragraph breaks so the extracted text is well-structured and easy to study.
- If multiple pages/files are provided, flow the content naturally or separate distinct sections cleanly.`,
      },
    ]

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      if (!page.base64Data) continue

      // Strip data URL prefix if present (e.g., "data:image/jpeg;base64,...")
      const cleanBase64 = page.base64Data.includes(',')
        ? page.base64Data.split(',')[1]
        : page.base64Data

      const mimeType = page.mimeType || 'image/jpeg'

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

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
    })

    let extractedHtml = (response.text || '').trim()

    // Strip accidental markdown code fences if the model included them
    extractedHtml = extractedHtml
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim()

    return NextResponse.json({
      success: true,
      html: extractedHtml,
    })
  } catch (err: unknown) {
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
