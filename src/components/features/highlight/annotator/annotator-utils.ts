import { DrawingStroke } from '@/src/types/highlight'

export const PEN_PRESET_COLORS = [
  '#000000', // Black
  '#2563eb', // Blue
  '#dc2626', // Red
  '#16a34a', // Green
  '#9333ea', // Purple
  '#ea580c', // Orange
]

export const TEXT_PRESET_COLORS = [
  '#000000',
  '#dc2626',
  '#2563eb',
  '#16a34a',
  '#9333ea',
]

// Helper to merge adjacent client rects belonging to the same line into single continuous highlights
export function mergeLineRects(
  rects: Array<{ x: number; y: number; width: number; height: number }>
) {
  if (rects.length <= 1) return rects

  // Sort by top y coordinate, then x coordinate
  const sorted = [...rects].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 6) {
      return a.y - b.y
    }
    return a.x - b.x
  })

  const merged: Array<{ x: number; y: number; width: number; height: number }> = []
  let current = { ...sorted[0] }

  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i]
    // Check if on same line: top bounds and heights are reasonably close
    const sameLine =
      Math.abs(current.y - next.y) < Math.max(6, current.height * 0.4) &&
      Math.abs(current.height - next.height) < Math.max(6, current.height * 0.4)

    // Check if horizontally touching or overlapping (allow small gap between words)
    const horizontallyTouching =
      next.x <= current.x + current.width + 8 && next.x + next.width >= current.x

    if (sameLine && horizontallyTouching) {
      const minX = Math.min(current.x, next.x)
      const maxX = Math.max(current.x + current.width, next.x + next.width)
      const minY = Math.min(current.y, next.y)
      const maxY = Math.max(current.y + current.height, next.y + next.height)
      current = {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      }
    } else {
      merged.push(current)
      current = { ...next }
    }
  }
  merged.push(current)
  return merged
}

// Helper to draw strokes onto a canvas context
export function drawStrokesOnCanvas(
  ctx: CanvasRenderingContext2D,
  strokes: DrawingStroke[],
  zoom: number
) {
  ctx.save()
  strokes.forEach((stroke) => {
    ctx.save()
    if (stroke.rect) {
      ctx.globalCompositeOperation = 'multiply'
      ctx.fillStyle = stroke.color
      ctx.globalAlpha = stroke.opacity || 0.45
      ctx.fillRect(
        stroke.rect.x * zoom,
        stroke.rect.y * zoom,
        stroke.rect.width * zoom,
        stroke.rect.height * zoom
      )
    } else if (stroke.points && stroke.points.length >= 2) {
      ctx.beginPath()
      if (stroke.type === 'highlighter') {
        ctx.globalCompositeOperation = 'multiply'
        ctx.strokeStyle = stroke.color
        ctx.globalAlpha = stroke.opacity || 0.45
        ctx.lineWidth = stroke.width * zoom
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
      } else {
        ctx.globalCompositeOperation = 'source-over'
        ctx.strokeStyle = stroke.color
        ctx.globalAlpha = stroke.opacity || 1
        ctx.lineWidth = stroke.width * zoom
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
      }

      const p0 = stroke.points[0]
      ctx.moveTo(p0.x * zoom, p0.y * zoom)
      for (let i = 1; i < stroke.points.length; i++) {
        const p = stroke.points[i]
        ctx.lineTo(p.x * zoom, p.y * zoom)
      }
      ctx.stroke()
    }
    ctx.restore()
  })
  ctx.restore()
}

