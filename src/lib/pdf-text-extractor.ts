import type { TextContent, TextItem } from 'pdfjs-dist/types/src/display/api'

interface PositionedTextRun {
  str: string
  x: number
  y: number
  width: number
  fontSize: number
}

interface VisualLine {
  y: number
  fontSize: number
  text: string
}

const MIN_SELECTABLE_CHARS = 25

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function isTextItem(item: TextContent['items'][number]): item is TextItem {
  return 'str' in item && typeof item.str === 'string'
}

function getBodyFontSize(runs: PositionedTextRun[]): number {
  const counts = new Map<number, number>()
  for (const run of runs) {
    if (!run.str.trim()) continue
    const rounded = Math.round(run.fontSize * 2) / 2
    counts.set(rounded, (counts.get(rounded) || 0) + run.str.trim().length)
  }

  let bestSize = 12
  let bestWeight = -1
  for (const [size, weight] of counts.entries()) {
    if (weight > bestWeight) {
      bestWeight = weight
      bestSize = size
    }
  }
  return bestSize || 12
}

/**
 * Converts a pdfjs-dist `TextContent` object into clean Tiptap-compatible HTML
 * when the page contains a real selectable text layer.
 */
export function extractHtmlFromPdfTextContent(textContent: TextContent): {
  hasSelectableText: boolean
  html: string
} {
  const runs: PositionedTextRun[] = []

  for (const item of textContent.items) {
    if (!isTextItem(item)) continue
    if (!item.str) continue

    const transform = Array.isArray(item.transform) ? item.transform : []
    const scaleY = typeof transform[3] === 'number' ? Math.abs(transform[3]) : 0
    const fontSize = scaleY || (typeof item.height === 'number' && item.height > 0 ? item.height : 12)
    const x = typeof transform[4] === 'number' ? transform[4] : 0
    const y = typeof transform[5] === 'number' ? transform[5] : 0
    const width = typeof item.width === 'number' ? item.width : 0

    runs.push({
      str: item.str,
      x,
      y,
      width,
      fontSize,
    })
  }

  const totalNonSpaceChars = runs
    .map((r) => r.str.replace(/\s+/g, ''))
    .join('').length

  if (totalNonSpaceChars < MIN_SELECTABLE_CHARS) {
    return { hasSelectableText: false, html: '' }
  }

  const bodyFontSize = getBodyFontSize(runs)

  // Sort top-to-bottom (PDF Y axis goes bottom-up), then left-to-right
  runs.sort((a, b) => {
    const yDiff = b.y - a.y
    if (Math.abs(yDiff) > Math.max(2, bodyFontSize * 0.35)) {
      return yDiff
    }
    return a.x - b.x
  })

  // Group into visual lines
  const lines: VisualLine[] = []
  let currentLineRuns: PositionedTextRun[] = []
  let currentY = runs[0].y

  const flushLine = () => {
    if (currentLineRuns.length === 0) return
    currentLineRuns.sort((a, b) => a.x - b.x)

    let lineText = ''
    let prevEndX: number | null = null
    let weightedFontSize = 0
    let totalChars = 0

    for (const run of currentLineRuns) {
      const piece = run.str
      if (prevEndX !== null) {
        const gap = run.x - prevEndX
        const needsSpace =
          gap > run.fontSize * 0.18 &&
          !lineText.endsWith(' ') &&
          !piece.startsWith(' ')
        if (needsSpace) {
          lineText += ' '
        }
      }
      lineText += piece
      prevEndX = run.x + run.width
      const len = piece.trim().length
      if (len > 0) {
        weightedFontSize += run.fontSize * len
        totalChars += len
      }
    }

    const cleaned = lineText.replace(/\s+/g, ' ').trim()
    if (cleaned) {
      lines.push({
        y: currentY,
        fontSize: totalChars > 0 ? weightedFontSize / totalChars : bodyFontSize,
        text: cleaned,
      })
    }
    currentLineRuns = []
  }

  for (const run of runs) {
    const lineTolerance = Math.max(2, Math.min(run.fontSize, bodyFontSize) * 0.4)
    if (Math.abs(run.y - currentY) > lineTolerance) {
      flushLine()
      currentY = run.y
    }
    currentLineRuns.push(run)
  }
  flushLine()

  if (lines.length === 0) {
    return { hasSelectableText: false, html: '' }
  }

  // Convert visual lines into Tiptap semantic HTML blocks
  const blocks: string[] = []
  let paragraphBuffer: string[] = []
  let listBuffer: { type: 'ul' | 'ol'; items: string[] } | null = null
  let prevLine: VisualLine | null = null

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return
    const joined = paragraphBuffer
      .join(' ')
      .replace(/([a-zA-Z])-\s+([a-z])/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim()
    if (joined) {
      blocks.push(`<p>${escapeHtml(joined)}</p>`)
    }
    paragraphBuffer = []
  }

  const flushList = () => {
    if (!listBuffer || listBuffer.items.length === 0) return
    const tag = listBuffer.type
    const itemsHtml = listBuffer.items
      .map((item) => `<li><p>${escapeHtml(item)}</p></li>`)
      .join('')
    blocks.push(`<${tag}>${itemsHtml}</${tag}>`)
    listBuffer = null
  }

  const bulletPattern = /^[•●▪◦‣\-*]\s+(.+)$/
  const orderedPattern = /^\d+[.)]\s+(.+)$/

  for (const line of lines) {
    const verticalGap = prevLine ? prevLine.y - line.y : 0
    const isLargeGap = prevLine !== null && verticalGap > bodyFontSize * 1.6

    const isH2 = line.fontSize >= bodyFontSize * 1.28 && line.text.length <= 160
    const isH3 =
      !isH2 && line.fontSize >= bodyFontSize * 1.12 && line.text.length <= 160

    const bulletMatch = line.text.match(bulletPattern)
    const orderedMatch = line.text.match(orderedPattern)

    if (isH2 || isH3) {
      flushParagraph()
      flushList()
      const tag = isH2 ? 'h2' : 'h3'
      blocks.push(`<${tag}>${escapeHtml(line.text)}</${tag}>`)
    } else if (bulletMatch) {
      flushParagraph()
      if (listBuffer && listBuffer.type !== 'ul') flushList()
      if (!listBuffer) listBuffer = { type: 'ul', items: [] }
      listBuffer.items.push(bulletMatch[1].trim())
    } else if (orderedMatch) {
      flushParagraph()
      if (listBuffer && listBuffer.type !== 'ol') flushList()
      if (!listBuffer) listBuffer = { type: 'ol', items: [] }
      listBuffer.items.push(orderedMatch[1].trim())
    } else {
      flushList()
      if (isLargeGap) {
        flushParagraph()
      }
      paragraphBuffer.push(line.text)
    }

    prevLine = line
  }

  flushParagraph()
  flushList()

  return {
    hasSelectableText: blocks.length > 0,
    html: blocks.join('\n'),
  }
}
