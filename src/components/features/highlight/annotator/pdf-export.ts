import { PDFDocument } from 'pdf-lib'
import { PageAnnotations } from '@/src/types/highlight'

interface ExportAnnotatedPdfOptions {
  signedUrl: string
  annotations: PageAnnotations[]
  title: string
}

// Download PDF with baked highlights and markings (supports Web Share API on mobile)
export async function exportAnnotatedPdf({
  signedUrl,
  annotations,
  title,
}: ExportAnnotatedPdfOptions) {
  // 1. Fetch original PDF binary
  const res = await fetch(signedUrl)
  if (!res.ok) throw new Error('Could not download original PDF')
  const originalPdfBytes = await res.arrayBuffer()

  // 2. Load into pdf-lib
  const pdfLibDoc = await PDFDocument.load(originalPdfBytes)
  const pages = pdfLibDoc.getPages()

  // 3. Render annotations overlay for each page that has annotations
  for (let pNum = 1; pNum <= pages.length; pNum++) {
    const pageData = annotations.find((p) => p.pageNumber === pNum)
    if (!pageData || (pageData.strokes.length === 0 && pageData.texts.length === 0)) {
      continue
    }

    const pdfPage = pages[pNum - 1]
    const { width: pWidth, height: pHeight } = pdfPage.getSize()

    // Create temporary offscreen canvas at high resolution
    const exportCanvas = window.document.createElement('canvas')
    const scale = 2.0 // 2x for sharp crisp vector rendering
    exportCanvas.width = pWidth * scale
    exportCanvas.height = pHeight * scale

    const ctx = exportCanvas.getContext('2d')
    if (!ctx) continue

    // Draw strokes
    pageData.strokes.forEach((stroke) => {
      ctx.save()

      if (stroke.rect) {
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = stroke.color
        ctx.globalAlpha = stroke.opacity || 0.5
        ctx.fillRect(
          stroke.rect.x * scale,
          stroke.rect.y * scale,
          stroke.rect.width * scale,
          stroke.rect.height * scale
        )
      } else if (stroke.points && stroke.points.length >= 2) {
        ctx.beginPath()

        if (stroke.type === 'highlighter') {
          ctx.globalCompositeOperation = 'multiply'
          ctx.strokeStyle = stroke.color
          ctx.globalAlpha = 0.5
          ctx.lineWidth = stroke.width * scale
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
        } else {
          ctx.globalCompositeOperation = 'source-over'
          ctx.strokeStyle = stroke.color
          ctx.globalAlpha = stroke.opacity || 1
          ctx.lineWidth = stroke.width * scale
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
        }

        const p0 = stroke.points[0]
        ctx.moveTo(p0.x * scale, p0.y * scale)
        for (let i = 1; i < stroke.points.length; i++) {
          const p = stroke.points[i]
          ctx.lineTo(p.x * scale, p.y * scale)
        }
        ctx.stroke()
      }

      ctx.restore()
    })

    // Draw texts (supports multi-line wrapping & Callout Pill / Plain styles)
    pageData.texts.forEach((textItem) => {
      ctx.save()
      const fontSizePx = textItem.fontSize * scale
      const lineHeightPx = fontSizePx * 1.35
      ctx.font = `600 ${fontSizePx}px sans-serif`
      ctx.textBaseline = 'top'

      const isPill = (textItem.style ?? 'pill') === 'pill'
      const padX = (isPill ? 8 : 4) * scale
      const padY = (isPill ? 4 : 2) * scale
      const startX = textItem.x * scale
      const startY = textItem.y * scale
      const maxTextWidth = Math.max(
        100 * scale,
        pWidth * scale - startX - padX * 2 - 10 * scale
      )

      // Word-wrap each paragraph line within maxTextWidth
      const rawLines = (textItem.text || '').split('\n')
      const wrappedLines: string[] = []

      for (const rawLine of rawLines) {
        if (!rawLine) {
          wrappedLines.push('')
          continue
        }
        const words = rawLine.split(' ')
        let currentLine = ''
        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word
          if (ctx.measureText(testLine).width > maxTextWidth && currentLine) {
            wrappedLines.push(currentLine)
            currentLine = word
          } else {
            currentLine = testLine
          }
        }
        if (currentLine) {
          wrappedLines.push(currentLine)
        }
      }

      const maxMeasuredWidth = wrappedLines.reduce(
        (max, line) => Math.max(max, ctx.measureText(line).width),
        0
      )
      const boxWidth = maxMeasuredWidth + padX * 2
      const boxHeight = wrappedLines.length * lineHeightPx + padY * 2

      if (isPill) {
        const radius = 6 * scale
        ctx.save()
        ctx.beginPath()
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(startX, startY, boxWidth, boxHeight, radius)
        } else {
          ctx.rect(startX, startY, boxWidth, boxHeight)
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'
        ctx.fill()
        ctx.lineWidth = 1 * scale
        ctx.strokeStyle = 'rgba(212, 212, 216, 0.85)'
        ctx.stroke()
        ctx.restore()
      }

      ctx.fillStyle = textItem.color
      wrappedLines.forEach((line, idx) => {
        ctx.fillText(line, startX + padX, startY + padY + idx * lineHeightPx)
      })
      ctx.restore()
    })

    // Export overlay to PNG data URL and embed in PDF
    const pngDataUrl = exportCanvas.toDataURL('image/png')
    exportCanvas.width = 0
    exportCanvas.height = 0
    const embeddedPng = await pdfLibDoc.embedPng(pngDataUrl)

    // pdf-lib origin is bottom-left
    pdfPage.drawImage(embeddedPng, {
      x: 0,
      y: 0,
      width: pWidth,
      height: pHeight,
    })
  }

  // 4. Save modified bytes
  const modifiedPdfBytes = await pdfLibDoc.save()
  const cleanTitle = title.replace(/[^\w\s-]/g, '').trim() || 'document'
  const filename = `${cleanTitle}-highlighted.pdf`
  const pdfFile = new File([new Uint8Array(modifiedPdfBytes)], filename, {
    type: 'application/pdf',
  })

  // Check for Web Share API support on mobile (native share sheet)
  if (
    typeof navigator !== 'undefined' &&
    navigator.canShare &&
    navigator.canShare({ files: [pdfFile] })
  ) {
    try {
      await navigator.share({
        files: [pdfFile],
        title,
      })
      return
    } catch (shareErr: unknown) {
      if ((shareErr as Error)?.name === 'AbortError') {
        return // User cancelled the share sheet
      }
    }
  }

  // Fallback standard browser download
  const blob = new Blob([new Uint8Array(modifiedPdfBytes)], { type: 'application/pdf' })
  const blobUrl = URL.createObjectURL(blob)

  const a = window.document.createElement('a')
  a.href = blobUrl
  a.download = filename
  window.document.body.appendChild(a)
  a.click()
  window.document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000)
}

