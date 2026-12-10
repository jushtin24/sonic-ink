import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import html2canvas from 'html2canvas'
import { toast } from '@/src/components/ui/toast'

export interface ExportNotePdfOptions {
  title: string
  tags?: string[]
  content: string
  updatedAt?: string
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatExportDate(dateStr?: string): string {
  const date = dateStr ? new Date(dateStr) : new Date()
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || 'Untitled Note'
}

function sanitizeNoteHtmlForExport(rawHtml: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(rawHtml, 'text/html')

  const forbiddenSelectors =
    'script, style, iframe, object, embed, link, meta, base, form, svg'
  doc.querySelectorAll(forbiddenSelectors).forEach((el) => el.remove())

  const allElements = doc.body.querySelectorAll('*')
  allElements.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      const value = attr.value.trim().toLowerCase()
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name)
      } else if (
        (name === 'href' || name === 'src' || name === 'xlink:href') &&
        (value.startsWith('javascript:') ||
          value.startsWith('vbscript:') ||
          value.startsWith('data:'))
      ) {
        el.removeAttribute(attr.name)
      }
    }
  })

  return doc.body.innerHTML
}

export async function exportNoteToPdf({
  title,
  tags = [],
  content,
  updatedAt,
}: ExportNotePdfOptions): Promise<void> {
  if (typeof window === 'undefined') return

  const cleanTitle = title.trim() || 'Untitled Note'
  const formattedDate = formatExportDate(updatedAt)

  const tagsHtml =
    tags.length > 0
      ? `<div class="note-tags">${tags
          .map((t) => `<span class="note-tag">#${escapeHtml(t)}</span>`)
          .join('')}</div>`
      : ''

  const sanitizedBody =
    content && content.trim().length > 0
      ? sanitizeNoteHtmlForExport(content).trim()
      : ''

  const bodyHtml = sanitizedBody
    ? sanitizedBody
    : '<p class="empty-note">No content in this note.</p>'

  const CONTAINER_WIDTH_PX = 794
  const SCALE = 2

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: ${CONTAINER_WIDTH_PX}px;
      background: #ffffff;
      color: #111827;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 15px;
      line-height: 1.6;
    }

    .note-doc-header {
      border-bottom: 1.5px solid #e5e7eb;
      padding-bottom: 14px;
      margin-bottom: 20px;
    }

    .note-doc-title {
      margin: 0 0 8px 0;
      font-size: 28px;
      font-weight: 700;
      line-height: 1.25;
      color: #111827;
      letter-spacing: -0.02em;
    }

    .note-doc-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      font-size: 12.5px;
      color: #6b7280;
    }

    .note-tags {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .note-tag {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 9999px;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      color: #374151;
      font-size: 11.5px;
      font-weight: 500;
    }

    .note-content > * + * {
      margin-top: 10px;
    }

    .note-content h1 {
      font-size: 22px;
      font-weight: 700;
      line-height: 1.3;
      margin-top: 18px;
      margin-bottom: 6px;
    }

    .note-content h2 {
      font-size: 18px;
      font-weight: 700;
      line-height: 1.35;
      margin-top: 16px;
      margin-bottom: 5px;
    }

    .note-content h3 {
      font-size: 15.5px;
      font-weight: 600;
      line-height: 1.4;
      margin-top: 14px;
      margin-bottom: 4px;
    }

    .note-content p {
      margin: 0;
    }

    .note-content ul {
      list-style-type: disc;
      padding-left: 22px;
      margin: 6px 0;
    }

    .note-content ol {
      list-style-type: decimal;
      padding-left: 22px;
      margin: 6px 0;
    }

    .note-content li {
      margin-top: 3px;
    }

    .note-content ul[data-type="taskList"] {
      list-style: none;
      padding-left: 2px;
    }

    .note-content ul[data-type="taskList"] li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }

    .note-content ul[data-type="taskList"] li > label {
      margin-top: 0;
      height: 1.6em;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
    }

    .note-content ul[data-type="taskList"] li > label input[type="checkbox"] {
      margin: 0;
    }

    .note-content ul[data-type="taskList"] li > div {
      flex: 1;
    }

    .note-content blockquote {
      border-left: 3px solid #c2410c;
      padding-left: 14px;
      margin: 12px 0;
      font-style: italic;
      color: #4b5563;
    }

    .note-content mark {
      background-color: #fef08a;
      color: inherit;
      border-radius: 2px;
      padding: 0 3px;
    }

    .note-content a {
      color: #c2410c;
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    .note-content pre {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 10px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12.5px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .note-content code {
      background: #f3f4f6;
      border-radius: 3px;
      padding: 1px 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
    }

    .note-content pre code {
      background: none;
      padding: 0;
    }

    .note-content hr {
      border: none;
      border-top: 1px solid #d1d5db;
      margin: 14px 0;
    }

    .note-content table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      margin: 12px 0;
    }

    .note-content th,
    .note-content td {
      border: 1px solid #d1d5db;
      padding: 7px 10px;
      vertical-align: top;
      text-align: left;
      word-wrap: break-word;
    }

    .note-content th {
      background: #f3f4f6;
      font-weight: 600;
    }

    .note-content .tiptap-column-block {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 14px;
      margin: 12px 0;
    }

    .note-content .tiptap-column-item {
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 10px 12px;
      background: #fafafa;
      min-width: 0;
    }

    .empty-note {
      color: #6b7280;
      font-style: italic;
    }
  </style>
</head>
<body>
  <header class="note-doc-header">
    <h1 class="note-doc-title">${escapeHtml(cleanTitle)}</h1>
    <div class="note-doc-meta">
      <span>Updated ${escapeHtml(formattedDate)}</span>
      ${tagsHtml}
    </div>
  </header>
  <main class="note-content">
    ${bodyHtml}
  </main>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.left = '-9999px'
  iframe.style.top = '0'
  iframe.style.width = `${CONTAINER_WIDTH_PX}px`
  iframe.style.height = '10px'
  iframe.style.border = '0'
  iframe.style.opacity = '0'
  iframe.style.pointerEvents = 'none'
  document.body.appendChild(iframe)

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
    if (!iframeDoc) {
      throw new Error('Unable to initialize PDF render frame')
    }

    iframeDoc.open()
    iframeDoc.write(html)
    iframeDoc.close()

    // Allow layout to settle
    await new Promise((resolve) => window.setTimeout(resolve, 60))

    const totalHeightPx = Math.max(1, iframeDoc.body.scrollHeight)
    iframe.style.height = `${totalHeightPx}px`

    // A4 page geometry in PDF points
    const A4_WIDTH = 595.28
    const A4_HEIGHT = 841.89
    const MARGIN_X = 40
    const MARGIN_TOP = 38
    const MARGIN_BOTTOM = 46
    const CONTENT_WIDTH_PT = A4_WIDTH - MARGIN_X * 2
    const CONTENT_HEIGHT_PT = A4_HEIGHT - MARGIN_TOP - MARGIN_BOTTOM

    const pxToPt = CONTENT_WIDTH_PT / CONTAINER_WIDTH_PX
    const maxPagePx = Math.floor(CONTENT_HEIGHT_PT / pxToPt)

    // Compute block-aware page slices to avoid cutting lines of text in half
    const blocks: Array<{ top: number; bottom: number }> = []
    const headerEl = iframeDoc.querySelector('.note-doc-header') as HTMLElement | null
    if (headerEl) {
      blocks.push({
        top: headerEl.offsetTop,
        bottom: headerEl.offsetTop + headerEl.offsetHeight,
      })
    }
    const contentChildren = iframeDoc.querySelectorAll('.note-content > *')
    contentChildren.forEach((child) => {
      const el = child as HTMLElement
      blocks.push({
        top: el.offsetTop,
        bottom: el.offsetTop + el.offsetHeight,
      })
    })

    const slices: Array<{ startPx: number; endPx: number }> = []
    let currentStart = 0

    while (currentStart < totalHeightPx) {
      const targetEnd = Math.min(totalHeightPx, currentStart + maxPagePx)
      let chosenEnd = targetEnd

      if (targetEnd < totalHeightPx) {
        // Find a block that crosses targetEnd and break right before it
        for (const blk of blocks) {
          if (blk.top > currentStart && blk.top < targetEnd && blk.bottom > targetEnd) {
            chosenEnd = blk.top
            break
          }
        }
      }

      if (chosenEnd <= currentStart) {
        chosenEnd = targetEnd
      }

      slices.push({ startPx: currentStart, endPx: chosenEnd })
      currentStart = chosenEnd
    }

    const fullCanvas = await html2canvas(iframeDoc.body, {
      scale: SCALE,
      width: CONTAINER_WIDTH_PX,
      height: totalHeightPx,
      windowWidth: CONTAINER_WIDTH_PX,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    })

    const pdfDoc = await PDFDocument.create()
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    // Fetch Sonic Ink logo for every page footer
    let logoImage: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null
    try {
      const logoRes = await fetch(`${window.location.origin}/sonicInk-logo/icon.png`)
      if (logoRes.ok) {
        const logoBytes = await logoRes.arrayBuffer()
        logoImage = await pdfDoc.embedPng(logoBytes)
      }
    } catch {
      // Proceed without logo image if fetch fails
    }

    const totalPages = slices.length

    for (let i = 0; i < totalPages; i++) {
      const { startPx, endPx } = slices[i]
      const sliceHeightPx = Math.max(1, endPx - startPx)
      const srcY = Math.round(startPx * SCALE)
      const srcH = Math.min(
        fullCanvas.height - srcY,
        Math.max(1, Math.round(sliceHeightPx * SCALE))
      )

      const pageCanvas = document.createElement('canvas')
      pageCanvas.width = fullCanvas.width
      pageCanvas.height = srcH
      const ctx = pageCanvas.getContext('2d')
      if (!ctx) continue

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height)
      ctx.drawImage(
        fullCanvas,
        0,
        srcY,
        fullCanvas.width,
        srcH,
        0,
        0,
        fullCanvas.width,
        srcH
      )

      const pngDataUrl = pageCanvas.toDataURL('image/png')
      pageCanvas.width = 0
      pageCanvas.height = 0
      const pngImage = await pdfDoc.embedPng(pngDataUrl)
      const drawHeightPt = (srcH / SCALE) * pxToPt

      const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT])
      page.drawImage(pngImage, {
        x: MARGIN_X,
        y: A4_HEIGHT - MARGIN_TOP - drawHeightPt,
        width: CONTENT_WIDTH_PT,
        height: drawHeightPt,
      })

      // Footer divider line
      page.drawLine({
        start: { x: MARGIN_X, y: 32 },
        end: { x: A4_WIDTH - MARGIN_X, y: 32 },
        thickness: 0.75,
        color: rgb(0.89, 0.91, 0.92),
      })

      // Footer left: Sonic Ink logo + brand name
      let brandTextX = MARGIN_X
      if (logoImage) {
        page.drawImage(logoImage, {
          x: MARGIN_X,
          y: 13,
          width: 14,
          height: 14,
        })
        brandTextX = MARGIN_X + 19
      }

      page.drawText('Sonic Ink', {
        x: brandTextX,
        y: 16.5,
        size: 8.5,
        font: fontBold,
        color: rgb(0.22, 0.25, 0.32),
      })

      // Footer right: Page X of Y
      const pageLabel = `Page ${i + 1} of ${totalPages}`
      const pageLabelWidth = fontRegular.widthOfTextAtSize(pageLabel, 8)
      page.drawText(pageLabel, {
        x: A4_WIDTH - MARGIN_X - pageLabelWidth,
        y: 16.5,
        size: 8,
        font: fontRegular,
        color: rgb(0.42, 0.45, 0.5),
      })
    }

    const pdfBytes = await pdfDoc.save()
    fullCanvas.width = 0
    fullCanvas.height = 0
    const blob = new Blob([new Uint8Array(pdfBytes)], {
      type: 'application/pdf',
    })
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `${sanitizeFilename(cleanTitle)}.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe)
    }
  }
}

export async function exportNotePdfWithToast(
  options: ExportNotePdfOptions
): Promise<void> {
  const toastId = toast.add({
    title: 'Exporting PDF',
    description: 'Generating your PDF document...',
    type: 'loading',
    timeout: 0,
  })

  // Yield a frame so the loading toast renders before heavy canvas work
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => window.setTimeout(resolve, 40))
  })

  try {
    await exportNoteToPdf(options)
    toast.update(toastId, {
      title: 'PDF Downloaded',
      description: `"${options.title.trim() || 'Untitled Note'}.pdf" saved to your device.`,
      type: 'success',
      timeout: 4000,
    })
  } catch (err: unknown) {
    toast.update(toastId, {
      title: 'Export Failed',
      description:
        err instanceof Error ? err.message : 'Failed to export note to PDF.',
      type: 'error',
      timeout: 5000,
    })
  }
}
