import * as React from 'react'
import { useState, useRef, useCallback } from 'react'
import {
  PageAnnotations,
  DrawingStroke,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
  Point,
} from '@/src/types/highlight'
import { soundManager } from './sound-manager'
import { useTextSelectionHighlight } from './use-text-selection-highlight'

interface UsePdfDrawingOptions {
  initialAnnotations: PageAnnotations[]
  currentTool: ToolType
  highlighterColor: HighlighterColor
  highlighterMode: HighlighterMode
  penColor: string
  penWidth: number
  zoom: number
  currentPage: number
}

export function usePdfDrawing({
  initialAnnotations,
  currentTool,
  highlighterColor,
  highlighterMode,
  penColor,
  penWidth,
  zoom,
  currentPage,
}: UsePdfDrawingOptions) {
  const [annotations, setAnnotations] = useState<PageAnnotations[]>(
    initialAnnotations && Array.isArray(initialAnnotations) ? initialAnnotations : []
  )
  const [isDirty, setIsDirty] = useState<boolean>(false)
  const [history, setHistory] = useState<PageAnnotations[][]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)

  const isDrawingRef = useRef<boolean>(false)
  const activeDrawingPageRef = useRef<number | null>(null)
  const currentStrokeRef = useRef<DrawingStroke | null>(null)

  const getPageAnnotations = useCallback(
    (pageNumber: number): PageAnnotations => {
      const found = annotations.find((p) => p.pageNumber === pageNumber)
      return found || { pageNumber, strokes: [], texts: [] }
    },
    [annotations]
  )

  const updateAnnotationsState = useCallback(
    (newAnnotations: PageAnnotations[]) => {
      setAnnotations(newAnnotations)
      setIsDirty(true)
      const nextHistory = history.slice(0, historyIndex + 1)
      nextHistory.push(newAnnotations)
      setHistory(nextHistory)
      setHistoryIndex(nextHistory.length - 1)
    },
    [history, historyIndex]
  )

  const { handleTextLayerPointerDown } = useTextSelectionHighlight({
    currentTool,
    highlighterMode,
    highlighterColor,
    zoom,
    currentPage,
    annotations,
    getPageAnnotations,
    updateAnnotationsState,
  })

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1]
      setHistoryIndex(historyIndex - 1)
      setAnnotations(prev)
      setIsDirty(true)
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1]
      setHistoryIndex(historyIndex + 1)
      setAnnotations(next)
      setIsDirty(true)
    }
  }

  const handleClearPage = () => {
    const next = annotations.map((p) =>
      p.pageNumber === currentPage ? { ...p, strokes: [], texts: [] } : p
    )
    updateAnnotationsState(next)
  }

  const handleDeleteText = (pageNumber: number, textId: string) => {
    const nextAnnotations = annotations.map((p) =>
      p.pageNumber === pageNumber
        ? { ...p, texts: p.texts.filter((t) => t.id !== textId) }
        : p
    )
    updateAnnotationsState(nextAnnotations)
  }

  const getCanvasCoords = (
    e: React.PointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ): Point => {
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    }
  }

  const handleEraseAt = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    const pt = getCanvasCoords(e, e.currentTarget)
    const pageData = getPageAnnotations(pageNumber)
    const threshold = 18

    const filteredStrokes = pageData.strokes.filter((stroke) => {
      if (stroke.rect) {
        const pad = 4
        return !(
          pt.x >= stroke.rect.x - pad &&
          pt.x <= stroke.rect.x + stroke.rect.width + pad &&
          pt.y >= stroke.rect.y - pad &&
          pt.y <= stroke.rect.y + stroke.rect.height + pad
        )
      }
      return !stroke.points.some(
        (p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= threshold + stroke.width / 2
      )
    })

    const filteredTexts = pageData.texts.filter(
      (t) => Math.hypot(t.x - pt.x, t.y - pt.y) > threshold + 15
    )

    if (
      filteredStrokes.length !== pageData.strokes.length ||
      filteredTexts.length !== pageData.texts.length
    ) {
      const updatedPage: PageAnnotations = {
        ...pageData,
        strokes: filteredStrokes,
        texts: filteredTexts,
      }
      updateAnnotationsState(
        annotations.map((p) => (p.pageNumber === pageNumber ? updatedPage : p))
      )
    }
  }

  const handlePointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    if (e.pointerType === 'touch' && !e.isPrimary) return
    soundManager.unlockAudio()

    if (currentTool === 'eraser') {
      handleEraseAt(e, pageNumber)
      return
    }

    if (currentTool === 'highlighter' && highlighterMode === 'freehand') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}
      activeDrawingPageRef.current = pageNumber
      isDrawingRef.current = true
      currentStrokeRef.current = {
        id: crypto.randomUUID(),
        type: 'highlighter',
        color: HIGHLIGHTER_SOUND_MAP[highlighterColor].hex,
        width: 22,
        opacity: 0.45,
        points: [getCanvasCoords(e, e.currentTarget)],
      }
      soundManager.startDrawingSound('highlighter', highlighterColor)
      return
    }

    if (currentTool !== 'pen') return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    activeDrawingPageRef.current = pageNumber
    isDrawingRef.current = true
    currentStrokeRef.current = {
      id: crypto.randomUUID(),
      type: 'pen',
      color: penColor,
      width: penWidth,
      opacity: 1,
      points: [getCanvasCoords(e, e.currentTarget)],
    }
    soundManager.startDrawingSound('pen')
  }

  const handlePointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    if (currentTool === 'eraser' && (e.buttons === 1 || e.buttons === 2)) {
      handleEraseAt(e, pageNumber)
      return
    }

    if (!isDrawingRef.current || !currentStrokeRef.current) return
    if (activeDrawingPageRef.current !== pageNumber) return

    const canvas = e.currentTarget
    const pt = getCanvasCoords(e, canvas)
    const stroke = currentStrokeRef.current
    const lastPt = stroke.points[stroke.points.length - 1]
    const dx = pt.x - lastPt.x
    const dy = pt.y - lastPt.y
    if (dx * dx + dy * dy < 4) return

    stroke.points.push(pt)
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
    ctx.globalCompositeOperation = stroke.type === 'highlighter' ? 'multiply' : 'source-over'
    ctx.strokeStyle = stroke.color
    ctx.globalAlpha = stroke.opacity || (stroke.type === 'highlighter' ? 0.45 : 1)
    ctx.lineWidth = stroke.width * zoom
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(lastPt.x * zoom, lastPt.y * zoom)
    ctx.lineTo(pt.x * zoom, pt.y * zoom)
    ctx.stroke()
    ctx.restore()
  }

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    soundManager.stopDrawingSound()
    if (e?.currentTarget?.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {}
    }

    if (!isDrawingRef.current || !currentStrokeRef.current) return
    isDrawingRef.current = false
    const pageNumber = activeDrawingPageRef.current
    activeDrawingPageRef.current = null
    if (!pageNumber) return

    const completedStroke = currentStrokeRef.current
    currentStrokeRef.current = null
    if (completedStroke.points.length < 2) return

    const pageData = getPageAnnotations(pageNumber)
    const updatedPage: PageAnnotations = {
      ...pageData,
      strokes: [...pageData.strokes, completedStroke],
    }

    const nextAnnotations = annotations.some((p) => p.pageNumber === pageNumber)
      ? annotations.map((p) => (p.pageNumber === pageNumber ? updatedPage : p))
      : [...annotations, updatedPage]

    updateAnnotationsState(nextAnnotations)
  }

  return {
    annotations,
    isDirty,
    setIsDirty,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    getPageAnnotations,
    updateAnnotationsState,
    handleUndo,
    handleRedo,
    handleClearPage,
    handleDeleteText,
    handleTextLayerPointerDown,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  }
}
