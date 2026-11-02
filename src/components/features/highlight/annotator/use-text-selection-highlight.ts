import * as React from 'react'
import { useEffect, useRef } from 'react'
import {
  PageAnnotations,
  DrawingStroke,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { soundManager } from './sound-manager'
import { mergeLineRects } from './annotator-utils'

interface UseTextSelectionHighlightOptions {
  currentTool: ToolType
  highlighterMode: HighlighterMode
  highlighterColor: HighlighterColor
  zoom: number
  currentPage: number
  annotations: PageAnnotations[]
  getPageAnnotations: (pageNumber: number) => PageAnnotations
  updateAnnotationsState: (newAnnotations: PageAnnotations[]) => void
}

export function useTextSelectionHighlight({
  currentTool,
  highlighterMode,
  highlighterColor,
  zoom,
  currentPage,
  annotations,
  getPageAnnotations,
  updateAnnotationsState,
}: UseTextSelectionHighlightOptions) {
  const isSelectingHighlightRef = useRef<boolean>(false)

  // Preload sounds on mount and cleanup on unmount
  useEffect(() => {
    soundManager.preloadSounds().catch(() => {})
    return () => {
      isSelectingHighlightRef.current = false
      soundManager.stopDrawingSound(false)
    }
  }, [])

  // Stop any active drawing sound when tool or highlighter mode changes
  useEffect(() => {
    isSelectingHighlightRef.current = false
    soundManager.stopDrawingSound(false)
    soundManager.unlockAudio()
  }, [currentTool, highlighterMode])

  // Pointer down on text layer (starts audio & selection mode)
  const handleTextLayerPointerDown = (
    e?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => {
    if (currentTool !== 'highlighter' || highlighterMode !== 'text') return
    if (e && 'button' in e && e.button !== 0) return
    soundManager.unlockAudio()
    if (isSelectingHighlightRef.current) return
    isSelectingHighlightRef.current = true
    soundManager.startDrawingSound('highlighter', highlighterColor)
  }

  // Global pointer up handler for text recognition highlighting across pages
  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (!isSelectingHighlightRef.current) return
      isSelectingHighlightRef.current = false
      soundManager.stopDrawingSound()

      if (currentTool !== 'highlighter' || highlighterMode !== 'text') return

      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) return
      if (!selection.toString().trim()) {
        selection.removeAllRanges()
        return
      }

      const range = selection.getRangeAt(0)
      const startNode = range.startContainer
      const startEl = startNode instanceof Element ? startNode : startNode.parentElement
      const pageEl = startEl?.closest('[data-page-number]')
      if (!pageEl) {
        selection.removeAllRanges()
        return
      }

      const pageNumStr = pageEl.getAttribute('data-page-number')
      const targetPageNumber = pageNumStr ? parseInt(pageNumStr, 10) : currentPage
      const textLayerEl = pageEl.querySelector('.pdf-text-layer') as HTMLElement | null
      if (!textLayerEl) {
        selection.removeAllRanges()
        return
      }

      const clientRects = Array.from(range.getClientRects())
      if (clientRects.length === 0) return

      const containerRect = textLayerEl.getBoundingClientRect()
      const rawRects = clientRects
        .filter((r) => r.width > 2 && r.height > 2)
        .filter(
          (r) =>
            r.right > containerRect.left &&
            r.left < containerRect.right &&
            r.bottom > containerRect.top &&
            r.top < containerRect.bottom
        )
        .map((r) => {
          const left = Math.max(r.left, containerRect.left)
          const top = Math.max(r.top, containerRect.top)
          const right = Math.min(r.right, containerRect.right)
          const bottom = Math.min(r.bottom, containerRect.bottom)
          return {
            x: (left - containerRect.left) / zoom,
            y: (top - containerRect.top) / zoom,
            width: (right - left) / zoom,
            height: (bottom - top) / zoom,
          }
        })

      if (rawRects.length === 0) return
      const mergedRects = mergeLineRects(rawRects)
      if (mergedRects.length === 0) return

      const colorHex = HIGHLIGHTER_SOUND_MAP[highlighterColor].hex
      const newStrokes: DrawingStroke[] = mergedRects.map((rect) => ({
        id: crypto.randomUUID(),
        type: 'highlighter',
        color: colorHex,
        width: rect.height,
        opacity: 0.45,
        points: [
          { x: rect.x, y: rect.y + rect.height / 2 },
          { x: rect.x + rect.width, y: rect.y + rect.height / 2 },
        ],
        rect,
      }))

      const pageData = getPageAnnotations(targetPageNumber)
      const updatedPage: PageAnnotations = {
        ...pageData,
        strokes: [...pageData.strokes, ...newStrokes],
      }

      const nextAnnotations = annotations.some((p) => p.pageNumber === targetPageNumber)
        ? annotations.map((p) => (p.pageNumber === targetPageNumber ? updatedPage : p))
        : [...annotations, updatedPage]

      updateAnnotationsState(nextAnnotations)
      selection.removeAllRanges()
    }

    const handleWindowBlur = () => {
      if (isSelectingHighlightRef.current) {
        isSelectingHighlightRef.current = false
        soundManager.stopDrawingSound(false)
      }
    }

    window.addEventListener('pointerup', handleGlobalPointerUp)
    window.addEventListener('mouseup', handleGlobalPointerUp)
    window.addEventListener('touchend', handleGlobalPointerUp)
    window.addEventListener('blur', handleWindowBlur)
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp)
      window.removeEventListener('mouseup', handleGlobalPointerUp)
      window.removeEventListener('touchend', handleGlobalPointerUp)
      window.removeEventListener('blur', handleWindowBlur)
    }
  }, [
    currentTool,
    highlighterMode,
    highlighterColor,
    zoom,
    currentPage,
    annotations,
    getPageAnnotations,
    updateAnnotationsState,
  ])

  return {
    handleTextLayerPointerDown,
  }
}

