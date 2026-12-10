import * as React from 'react'
import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import {
  PageAnnotations,
  DrawingStroke,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
  Point,
} from '@/src/types/highlight'
import { soundManager } from './sound-manager'
import { useTextSelectionHighlight } from './use-text-selection-highlight'

const MAX_HISTORY = 50
const EMPTY_STROKES: DrawingStroke[] = []
const EMPTY_TEXTS: TextAnnotation[] = []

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
  const initialList =
    initialAnnotations && Array.isArray(initialAnnotations) ? initialAnnotations : []
  const [annotations, setAnnotations] = useState<PageAnnotations[]>(initialList)
  const [isDirty, setIsDirty] = useState<boolean>(false)
  const [history, setHistory] = useState<PageAnnotations[][]>([initialList])
  const [historyIndex, setHistoryIndex] = useState<number>(0)

  const annotationsRef = useRef<PageAnnotations[]>(initialList)
  const historyRef = useRef<PageAnnotations[][]>([initialList])
  const historyIndexRef = useRef<number>(0)
  const emptyPagesCacheRef = useRef<Map<number, PageAnnotations>>(new Map())

  useEffect(() => {
    annotationsRef.current = annotations
  }, [annotations])

  useEffect(() => {
    historyRef.current = history
    historyIndexRef.current = historyIndex
  }, [history, historyIndex])

  const isDrawingRef = useRef<boolean>(false)
  const activeDrawingPageRef = useRef<number | null>(null)
  const currentStrokeRef = useRef<DrawingStroke | null>(null)

  const annotationsByPage = useMemo(
    () => new Map(annotations.map((p) => [p.pageNumber, p])),
    [annotations]
  )

  const getPageAnnotations = useCallback(
    (pageNumber: number): PageAnnotations => {
      const found = annotationsByPage.get(pageNumber)
      if (found) return found
      let cached = emptyPagesCacheRef.current.get(pageNumber)
      if (!cached) {
        cached = { pageNumber, strokes: EMPTY_STROKES, texts: EMPTY_TEXTS }
        emptyPagesCacheRef.current.set(pageNumber, cached)
      }
      return cached
    },
    [annotationsByPage]
  )

  const updateAnnotationsState = useCallback((newAnnotations: PageAnnotations[]) => {
    annotationsRef.current = newAnnotations
    setAnnotations(newAnnotations)
    setIsDirty(true)
    const sliced = historyRef.current.slice(0, historyIndexRef.current + 1)
    sliced.push(newAnnotations)
    const nextHistory =
      sliced.length > MAX_HISTORY ? sliced.slice(sliced.length - MAX_HISTORY) : sliced
    const nextIdx = nextHistory.length - 1
    historyRef.current = nextHistory
    historyIndexRef.current = nextIdx
    setHistory(nextHistory)
    setHistoryIndex(nextIdx)
  }, [])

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

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      const nextIdx = historyIndexRef.current - 1
      const prev = historyRef.current[nextIdx]
      historyIndexRef.current = nextIdx
      annotationsRef.current = prev
      setHistoryIndex(nextIdx)
      setAnnotations(prev)
      setIsDirty(true)
    }
  }, [])

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      const nextIdx = historyIndexRef.current + 1
      const next = historyRef.current[nextIdx]
      historyIndexRef.current = nextIdx
      annotationsRef.current = next
      setHistoryIndex(nextIdx)
      setAnnotations(next)
      setIsDirty(true)
    }
  }, [])

  const handleClearPage = useCallback(() => {
    const next = annotationsRef.current.map((p) =>
      p.pageNumber === currentPage ? { ...p, strokes: [], texts: [] } : p
    )
    updateAnnotationsState(next)
  }, [currentPage, updateAnnotationsState])

  const handleDeleteText = useCallback(
    (pageNumber: number, textId: string) => {
      const nextAnnotations = annotationsRef.current.map((p) =>
        p.pageNumber === pageNumber
          ? { ...p, texts: p.texts.filter((t) => t.id !== textId) }
          : p
      )
      updateAnnotationsState(nextAnnotations)
    },
    [updateAnnotationsState]
  )

  const handleMoveText = useCallback(
    (pageNumber: number, textId: string, newX: number, newY: number) => {
      const currentList = annotationsRef.current
      const pageData = currentList.find((p) => p.pageNumber === pageNumber) || {
        pageNumber,
        strokes: EMPTY_STROKES,
        texts: EMPTY_TEXTS,
      }
      const target = pageData.texts.find((t) => t.id === textId)
      if (!target) return
      if (Math.abs(target.x - newX) < 0.5 && Math.abs(target.y - newY) < 0.5) return

      const updatedTexts = pageData.texts.map((t) =>
        t.id === textId ? { ...t, x: Math.round(newX * 10) / 10, y: Math.round(newY * 10) / 10 } : t
      )
      const nextAnnotations = currentList.some((p) => p.pageNumber === pageNumber)
        ? currentList.map((p) => (p.pageNumber === pageNumber ? { ...p, texts: updatedTexts } : p))
        : [...currentList, { pageNumber, strokes: [], texts: updatedTexts }]

      updateAnnotationsState(nextAnnotations)
    },
    [updateAnnotationsState]
  )

  const getCanvasCoords = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement): Point => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: (e.clientX - rect.left) / zoom,
        y: (e.clientY - rect.top) / zoom,
      }
    },
    [zoom]
  )

  const handleEraseAt = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => {
      const pt = getCanvasCoords(e, e.currentTarget)
      const currentList = annotationsRef.current
      const pageData = currentList.find((p) => p.pageNumber === pageNumber)
      if (!pageData) return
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

      const filteredTexts = pageData.texts.filter((t) => {
        const lines = (t.text || '').split('\n')
        const maxLineChars = Math.max(1, ...lines.map((l) => l.length))
        const approxWidth = Math.max(36, maxLineChars * t.fontSize * 0.58 + 16)
        const approxHeight = Math.max(24, lines.length * t.fontSize * 1.35 + 10)
        const pad = 10
        const insideBox =
          pt.x >= t.x - pad &&
          pt.x <= t.x + approxWidth + pad &&
          pt.y >= t.y - pad &&
          pt.y <= t.y + approxHeight + pad
        return !insideBox
      })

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
          currentList.map((p) => (p.pageNumber === pageNumber ? updatedPage : p))
        )
      }
    },
    [getCanvasCoords, updateAnnotationsState]
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => {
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
    },
    [
      currentTool,
      highlighterColor,
      highlighterMode,
      penColor,
      penWidth,
      getCanvasCoords,
      handleEraseAt,
    ]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => {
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
    },
    [currentTool, zoom, getCanvasCoords, handleEraseAt]
  )

  const handlePointerUp = useCallback(
    (e?: React.PointerEvent<HTMLCanvasElement>) => {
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

      const currentList = annotationsRef.current
      const pageData = currentList.find((p) => p.pageNumber === pageNumber) || {
        pageNumber,
        strokes: EMPTY_STROKES,
        texts: EMPTY_TEXTS,
      }
      const updatedPage: PageAnnotations = {
        ...pageData,
        strokes: [...pageData.strokes, completedStroke],
      }

      const nextAnnotations = currentList.some((p) => p.pageNumber === pageNumber)
        ? currentList.map((p) => (p.pageNumber === pageNumber ? updatedPage : p))
        : [...currentList, updatedPage]

      updateAnnotationsState(nextAnnotations)
    },
    [updateAnnotationsState]
  )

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
    handleMoveText,
    handleTextLayerPointerDown,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  }
}
