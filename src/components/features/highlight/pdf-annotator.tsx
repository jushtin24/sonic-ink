'use client'

import * as React from 'react'
import { useState, useEffect, useRef, useCallback, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import * as pdfjsLib from 'pdfjs-dist'
import { PDFDocument } from 'pdf-lib'
import {
  HighlightDocument,
  PageAnnotations,
  DrawingStroke,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
  Point,
} from '@/src/types/highlight'
import {
  saveDocumentAnnotations,
  updateHighlightDocument,
  deleteHighlightDocument,
} from '@/src/app/actions/highlight'
import { soundManager } from './sound-manager'
import { AnnotatorToolbar } from './annotator-toolbar'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu'
import {
  ChevronLeft,
  Save,
  Download,
  Trash2,
  Check,
  Loader2,
  AlertCircle,
  Pencil,
  MoreVertical,
  Maximize2,
  FileText,
  ScrollText,
  RotateCcw,
} from 'lucide-react'

// Set up local worker
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
}

// Helper to merge adjacent client rects belonging to the same line into single continuous highlights
function mergeLineRects(rects: Array<{ x: number; y: number; width: number; height: number }>) {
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
      next.x <= current.x + current.width + 8 &&
      next.x + next.width >= current.x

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
function drawStrokesOnCanvas(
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

interface PdfPageViewProps {
  pageNumber: number
  totalNumPages: number
  pdfDoc: pdfjsLib.PDFDocumentProxy
  zoom: number
  pageAnnotations: PageAnnotations
  currentTool: ToolType
  highlighterColor: HighlighterColor
  highlighterMode: HighlighterMode
  isContinuous: boolean
  onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => void
  onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => void
  onPointerUp: (e?: React.PointerEvent<HTMLCanvasElement>) => void
  onCanvasClick: (e: React.MouseEvent<HTMLCanvasElement>, pageNumber: number) => void
  onEditText: (pageNumber: number, textId: string, currentText: string, currentItem?: TextAnnotation) => void
  onDeleteText: (pageNumber: number, textId: string) => void
  onTextLayerPointerDown: (e?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => void
  onVisible?: (pageNumber: number) => void
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}

function PdfPageView({
  pageNumber,
  totalNumPages,
  pdfDoc,
  zoom,
  pageAnnotations,
  currentTool,
  highlighterColor,
  highlighterMode,
  isContinuous,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCanvasClick,
  onEditText,
  onDeleteText,
  onTextLayerPointerDown,
  onVisible,
  scrollContainerRef,
}: PdfPageViewProps) {
  const pageContainerRef = useRef<HTMLDivElement | null>(null)
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const annotCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const textLayerRef = useRef<HTMLDivElement | null>(null)
  const highlighterColorRef = useRef(highlighterColor)
  useEffect(() => {
    highlighterColorRef.current = highlighterColor
  }, [highlighterColor])

  // IntersectionObserver to report visibility in continuous scroll mode
  useEffect(() => {
    if (!isContinuous || !onVisible || !pageContainerRef.current) return
    const el = pageContainerRef.current
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
            onVisible(pageNumber)
          }
        })
      },
      {
        root: scrollContainerRef?.current || null,
        threshold: [0.1, 0.2, 0.5],
      }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [isContinuous, onVisible, pageNumber, scrollContainerRef])

  // Redraw annotations on canvas whenever pageAnnotations or zoom changes
  const redrawAnnotations = useCallback(() => {
    const canvas = annotCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    drawStrokesOnCanvas(ctx, pageAnnotations?.strokes || [], zoom)
  }, [pageAnnotations?.strokes, zoom])

  useEffect(() => {
    redrawAnnotations()
  }, [redrawAnnotations])

  // Update selection highlight color on text layer without re-rendering PDF
  useEffect(() => {
    if (textLayerRef.current) {
      textLayerRef.current.style.setProperty(
        '--selection-color',
        `${HIGHLIGHTER_SOUND_MAP[highlighterColor].hex}66`
      )
    }
  }, [highlighterColor])

  // Render base PDF canvas and textLayer
  useEffect(() => {
    let renderTask: pdfjsLib.RenderTask | null = null
    let activeTextLayer: pdfjsLib.TextLayer | null = null
    let cancelled = false

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled) return
        const viewport = page.getViewport({ scale: zoom })

        const pdfCanvas = pdfCanvasRef.current
        const annotCanvas = annotCanvasRef.current
        const textContainer = textLayerRef.current
        if (!pdfCanvas || !annotCanvas) return

        const ctx = pdfCanvas.getContext('2d')
        if (!ctx) return

        pdfCanvas.width = viewport.width
        pdfCanvas.height = viewport.height
        pdfCanvas.style.width = `${viewport.width}px`
        pdfCanvas.style.height = `${viewport.height}px`

        annotCanvas.width = viewport.width
        annotCanvas.height = viewport.height
        annotCanvas.style.width = `${viewport.width}px`
        annotCanvas.style.height = `${viewport.height}px`

        if (textContainer) {
          textContainer.style.width = `${viewport.width}px`
          textContainer.style.height = `${viewport.height}px`
          textContainer.style.setProperty('--total-scale-factor', `${zoom}`)
          textContainer.style.setProperty('--scale-round-x', '1px')
          textContainer.style.setProperty('--scale-round-y', '1px')
          textContainer.style.setProperty(
            '--selection-color',
            `${HIGHLIGHTER_SOUND_MAP[highlighterColorRef.current].hex}66`
          )
          textContainer.style.color = 'transparent'
          textContainer.style.webkitTextFillColor = 'transparent'
          textContainer.innerHTML = ''
        }

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas: pdfCanvas,
        })
        await renderTask.promise
        if (cancelled) return

        if (textContainer) {
          const textContent = await page.getTextContent()
          if (!cancelled) {
            activeTextLayer = new pdfjsLib.TextLayer({
              textContentSource: textContent,
              container: textContainer,
              viewport,
            })
            await activeTextLayer.render()
          }
        }

        redrawAnnotations()
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') {
          console.error(`Page ${pageNumber} render error:`, err)
        }
      }
    }

    render()
    return () => {
      cancelled = true
      if (renderTask) renderTask.cancel()
      if (activeTextLayer) activeTextLayer.cancel()
    }
  }, [pdfDoc, pageNumber, zoom, redrawAnnotations])

  // Determine pointer interactions based on active tool and mode
  const isHighlighterTextMode = currentTool === 'highlighter' && highlighterMode === 'text'
  const isPanMode = currentTool === 'select'

  return (
    <div
      ref={pageContainerRef}
      id={`pdf-page-${pageNumber}`}
      data-page-number={pageNumber}
      className="flex flex-col items-center shrink-0"
    >
      <div className="relative shadow-2xl rounded-sm bg-white overflow-hidden transition-all shrink-0">
        {/* Base PDF Canvas */}
        <canvas ref={pdfCanvasRef} className="block select-none pointer-events-none" />

        {/* PDF.js Text Layer for text recognition & selection */}
        <div
          ref={textLayerRef}
          className="pdf-text-layer textLayer absolute inset-0 z-10"
          style={{
            color: 'transparent',
            WebkitTextFillColor: 'transparent',
            pointerEvents: isHighlighterTextMode ? 'auto' : 'none',
            cursor: isHighlighterTextMode ? 'text' : 'default',
          }}
          onPointerDown={onTextLayerPointerDown}
          onMouseDown={onTextLayerPointerDown}
        />

        {/* Interactive Annotation Canvas */}
        <canvas
          ref={annotCanvasRef}
          data-page-number={pageNumber}
          className="absolute inset-0 z-20 touch-none"
          style={{
            pointerEvents: isHighlighterTextMode || isPanMode ? 'none' : 'auto',
            cursor:
              currentTool === 'pen'
                ? 'crosshair'
                : currentTool === 'highlighter'
                ? 'crosshair'
                : currentTool === 'text'
                ? 'text'
                : currentTool === 'eraser'
                ? 'cell'
                : 'default',
          }}
          onPointerDown={(e) => onPointerDown(e, pageNumber)}
          onPointerMove={(e) => onPointerMove(e, pageNumber)}
          onPointerUp={(e) => onPointerUp(e)}
          onPointerCancel={(e) => onPointerUp(e)}
          onClick={(e) => onCanvasClick(e, pageNumber)}
        />

        {/* Placed Text Annotations Overlay */}
        <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
          {(pageAnnotations?.texts || []).map((item) => (
            <div
              key={item.id}
              className="absolute pointer-events-auto group/item flex items-center gap-1 rounded bg-background/85 px-1.5 py-0.5 shadow-xs border border-border/40 backdrop-blur-xs transition-shadow hover:ring-1 hover:ring-primary cursor-pointer active:scale-95 select-none"
              style={{
                left: `${item.x * zoom}px`,
                top: `${item.y * zoom}px`,
                fontSize: `${item.fontSize * zoom}px`,
                color: item.color,
              }}
              onClick={(e) => {
                e.stopPropagation()
                onEditText(pageNumber, item.id, item.text, item)
              }}
            >
              <span className="font-medium whitespace-pre-wrap">{item.text}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onDeleteText(pageNumber, item.id)
                }}
                className="opacity-0 group-hover/item:opacity-100 rounded hover:bg-destructive/10 p-0.5 text-destructive ml-1 sm:block hidden"
                title="Delete note"
              >
                <Trash2 className="size-3 text-destructive" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {isContinuous && totalNumPages > 1 && (
        <span className="mt-2 text-xs font-medium text-muted-foreground select-none">
          Page {pageNumber} of {totalNumPages}
        </span>
      )}
    </div>
  )
}

interface TextNoteModalState {
  pageNumber: number
  textId: string | null
  text: string
  x: number
  y: number
  color: string
  fontSize: number
}

interface PdfAnnotatorProps {
  document: HighlightDocument
  signedUrl: string
}

export function PdfAnnotator({ document: initialDoc, signedUrl }: PdfAnnotatorProps) {
  const router = useRouter()
  const [doc, setDoc] = useState<HighlightDocument>(initialDoc)
  const [title, setTitle] = useState(initialDoc.title)
  const [isEditingTitle, setIsEditingTitle] = useState(false)

  // PDF loading states
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState<number>(0)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [pdfLoading, setPdfLoading] = useState<boolean>(true)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number>(1.2)
  const [viewMode, setViewMode] = useState<'single' | 'continuous'>('continuous')

  // Tool states (defaults to highlighter, mode: text)
  const [currentTool, setCurrentTool] = useState<ToolType>('highlighter')
  const [highlighterColor, setHighlighterColor] = useState<HighlighterColor>('yellow')
  const [highlighterMode, setHighlighterMode] = useState<HighlighterMode>('text')
  const [penColor, setPenColor] = useState<string>('#000000')
  const [penWidth, setPenWidth] = useState<number>(3)
  const [textSize, setTextSize] = useState<number>(18)
  const [textColor, setTextColor] = useState<string>('#000000')
  const [isMuted, setIsMuted] = useState<boolean>(false)

  // Annotations state: array of PageAnnotations
  const [annotations, setAnnotations] = useState<PageAnnotations[]>(
    initialDoc.annotations && Array.isArray(initialDoc.annotations)
      ? initialDoc.annotations
      : []
  )
  const [isDirty, setIsDirty] = useState<boolean>(false)

  // History stack for undo / redo
  const [history, setHistory] = useState<PageAnnotations[][]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)

  // Text Note Dialog state (replaces window.prompt)
  const [noteModal, setNoteModal] = useState<TextNoteModalState | null>(null)

  // In-flight drawing stroke and text selection
  const isDrawingRef = useRef<boolean>(false)
  const activeDrawingPageRef = useRef<number | null>(null)
  const currentStrokeRef = useRef<DrawingStroke | null>(null)
  const isSelectingHighlightRef = useRef<boolean>(false)

  // Scroll container viewport element and pages wrapper ref for smooth pinch-to-zoom
  const containerRef = useRef<HTMLDivElement | null>(null)
  const pagesWrapperRef = useRef<HTMLDivElement | null>(null)

  // Pinch-to-zoom gesture refs
  const isPinchingRef = useRef<boolean>(false)
  const pinchStartDistRef = useRef<number>(0)
  const pinchStartZoomRef = useRef<number>(1.2)

  // Status and Modals
  const [isSaving, startSaveTransition] = useTransition()
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()
  const [unsavedLeaveOpen, setUnsavedLeaveOpen] = useState(false)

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

  // Handle browser beforeunload warning when isDirty
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  // Pinch-to-Zoom Gesture Handler on the PDF container
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchingRef.current = true
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        pinchStartDistRef.current = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
        pinchStartZoomRef.current = zoom
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (isPinchingRef.current && e.touches.length === 2) {
        e.preventDefault() // Block browser default whole-page viewport scaling
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        const currentDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
        if (pinchStartDistRef.current > 0 && pagesWrapperRef.current) {
          const scale = currentDist / pinchStartDistRef.current
          pagesWrapperRef.current.style.transform = `scale(${scale})`
          pagesWrapperRef.current.style.transformOrigin = 'center 20%'
        }
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (isPinchingRef.current && e.touches.length < 2) {
        isPinchingRef.current = false
        if (pagesWrapperRef.current) {
          const transform = pagesWrapperRef.current.style.transform
          pagesWrapperRef.current.style.transform = 'none'
          const match = transform.match(/scale\(([^)]+)\)/)
          if (match && match[1]) {
            const scaleFactor = parseFloat(match[1])
            if (!isNaN(scaleFactor) && scaleFactor > 0.2 && scaleFactor < 5.0) {
              const targetZoom = Math.min(
                3.0,
                Math.max(0.5, Math.round(pinchStartZoomRef.current * scaleFactor * 100) / 100)
              )
              setZoom(targetZoom)
            }
          }
        }
      }
    }

    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd, { passive: true })
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true })

    return () => {
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
      container.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [zoom])

  const [loadedUrl, setLoadedUrl] = useState(signedUrl)
  if (loadedUrl !== signedUrl) {
    setLoadedUrl(signedUrl)
    setPdfLoading(true)
    setPdfError(null)
  }

  // Load PDF from signedUrl
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
        }
        const loadingTask = pdfjsLib.getDocument({
          url: signedUrl,
          cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.4.299'}/cmaps/`,
          cMapPacked: true,
        })
        const loadedPdf = await loadingTask.promise
        if (!cancelled) {
          setPdfDoc(loadedPdf)
          setNumPages(loadedPdf.numPages)
          setPdfLoading(false)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          console.error('Error loading PDF document:', err)
          setPdfError(err instanceof Error ? err.message : 'Failed to load PDF file')
          setPdfLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [signedUrl])

  // Get specific page annotations
  const getPageAnnotations = useCallback(
    (pageNumber: number): PageAnnotations => {
      const found = annotations.find((p) => p.pageNumber === pageNumber)
      return found || { pageNumber, strokes: [], texts: [] }
    },
    [annotations]
  )

  // Update annotations state and history
  const updateAnnotationsState = useCallback(
    (newAnnotations: PageAnnotations[]) => {
      setAnnotations(newAnnotations)
      setIsDirty(true)

      // Push to history
      const nextHistory = history.slice(0, historyIndex + 1)
      nextHistory.push(newAnnotations)
      setHistory(nextHistory)
      setHistoryIndex(nextHistory.length - 1)
    },
    [history, historyIndex]
  )

  // Undo and Redo handlers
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

  // Clear current page annotations
  const handleClearPage = () => {
    const next = annotations.map((p) =>
      p.pageNumber === currentPage ? { ...p, strokes: [], texts: [] } : p
    )
    updateAnnotationsState(next)
  }

  // Pointer down on text layer (starts audio & selection mode)
  const handleTextLayerPointerDown = (
    e?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => {
    if (currentTool !== 'highlighter' || highlighterMode !== 'text') return
    if (e && 'button' in e && e.button !== 0) return // Only primary (left) button
    soundManager.unlockAudio()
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
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        return
      }

      // Check text is not empty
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

  // Pointer event helpers for drawing & audio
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

  const handlePointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    // If multi-touch gesture active (e.g. 2-finger pan/pinch), ignore drawing
    if (e.pointerType === 'touch' && !e.isPrimary) {
      return
    }

    // Unlock Web Audio context on user gesture
    soundManager.unlockAudio()

    if (currentTool === 'eraser') {
      handleEraseAt(e, pageNumber)
      return
    }

    // Freehand Highlighter mode
    if (currentTool === 'highlighter' && highlighterMode === 'freehand') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}

      activeDrawingPageRef.current = pageNumber
      isDrawingRef.current = true
      const canvas = e.currentTarget
      const pt = getCanvasCoords(e, canvas)

      currentStrokeRef.current = {
        id: crypto.randomUUID(),
        type: 'highlighter',
        color: HIGHLIGHTER_SOUND_MAP[highlighterColor].hex,
        width: 22,
        opacity: 0.45,
        points: [pt],
      }

      soundManager.startDrawingSound('highlighter', highlighterColor)
      return
    }

    // Freehand Pen Tool
    if (currentTool !== 'pen') {
      return
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore pointer capture fallback
    }

    activeDrawingPageRef.current = pageNumber
    isDrawingRef.current = true
    const canvas = e.currentTarget
    const pt = getCanvasCoords(e, canvas)

    currentStrokeRef.current = {
      id: crypto.randomUUID(),
      type: 'pen',
      color: penColor,
      width: penWidth,
      opacity: 1,
      points: [pt],
    }

    // Start playing sound once for this pen stroke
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

    // Distance threshold to avoid redundant points
    const dx = pt.x - lastPt.x
    const dy = pt.y - lastPt.y
    if (dx * dx + dy * dy < 4) return

    stroke.points.push(pt)

    // Incremental draw on canvas for instant visual feedback
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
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

    ctx.beginPath()
    ctx.moveTo(lastPt.x * zoom, lastPt.y * zoom)
    ctx.lineTo(pt.x * zoom, pt.y * zoom)
    ctx.stroke()
    ctx.restore()
  }

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    soundManager.stopDrawingSound()

    if (e && e.currentTarget && e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore
      }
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

  // Erase stroke or text near pointer
  const handleEraseAt = (
    e: React.PointerEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    const canvas = e.currentTarget
    const pt = getCanvasCoords(e, canvas)
    const pageData = getPageAnnotations(pageNumber)
    const threshold = 18

    // Filter out strokes that pass close to pt or contain pt in their rect
    const filteredStrokes = pageData.strokes.filter((stroke) => {
      if (stroke.rect) {
        const pad = 4
        const inRect =
          pt.x >= stroke.rect.x - pad &&
          pt.x <= stroke.rect.x + stroke.rect.width + pad &&
          pt.y >= stroke.rect.y - pad &&
          pt.y <= stroke.rect.y + stroke.rect.height + pad
        return !inRect
      }
      return !stroke.points.some((p) => {
        const d = Math.hypot(p.x - pt.x, p.y - pt.y)
        return d <= threshold + stroke.width / 2
      })
    })

    // Filter out texts near pt
    const filteredTexts = pageData.texts.filter((t) => {
      const d = Math.hypot(t.x - pt.x, t.y - pt.y)
      return d > threshold + 15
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
      const nextAnnotations = annotations.map((p) =>
        p.pageNumber === pageNumber ? updatedPage : p
      )
      updateAnnotationsState(nextAnnotations)
    }
  }

  // Text insertion on click when text tool is active (opens mobile-friendly dialog)
  const handleCanvasClick = (
    e: React.MouseEvent<HTMLCanvasElement>,
    pageNumber: number
  ) => {
    if (currentTool !== 'text') return

    const canvas = e.currentTarget
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom

    setNoteModal({
      pageNumber,
      textId: null,
      text: '',
      x,
      y,
      color: textColor,
      fontSize: textSize,
    })
  }

  // Open note dialog for editing
  const handleEditText = (
    pageNumber: number,
    textId: string,
    currentVal: string,
    currentItem?: TextAnnotation
  ) => {
    setNoteModal({
      pageNumber,
      textId,
      text: currentVal,
      x: currentItem?.x ?? 0,
      y: currentItem?.y ?? 0,
      color: currentItem?.color ?? textColor,
      fontSize: currentItem?.fontSize ?? textSize,
    })
  }

  const handleDeleteText = (pageNumber: number, textId: string) => {
    const nextAnnotations = annotations.map((p) =>
      p.pageNumber === pageNumber
        ? { ...p, texts: p.texts.filter((t) => t.id !== textId) }
        : p
    )
    updateAnnotationsState(nextAnnotations)
  }

  // Continuous scroll page visibility tracking
  const handlePageVisible = useCallback((pageNumber: number) => {
    setCurrentPage(pageNumber)
  }, [])

  // Page navigation handler
  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage < 1 || newPage > numPages) return
      setCurrentPage(newPage)
      if (viewMode === 'continuous') {
        const pageEl = window.document.getElementById(`pdf-page-${newPage}`)
        if (pageEl) {
          pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
    },
    [numPages, viewMode]
  )

  // Save annotations to database
  const handleSave = () => {
    startSaveTransition(async () => {
      const res = await saveDocumentAnnotations(doc.id, annotations)
      if (res.success) {
        setIsDirty(false)
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 2500)
      } else {
        alert(`Error saving document: ${res.error}`)
      }
    })
  }

  // Rename document
  const handleRename = async () => {
    if (!title.trim() || title === doc.title) {
      setIsEditingTitle(false)
      return
    }
    const res = await updateHighlightDocument(doc.id, { title: title.trim() })
    if (res.success && res.document) {
      setDoc(res.document)
      setIsEditingTitle(false)
    }
  }

  // Delete document
  const handleDelete = () => {
    startDeleteTransition(async () => {
      const res = await deleteHighlightDocument(doc.id)
      if (res.success) {
        setIsDirty(false)
        router.push('/highlight')
      } else {
        alert(`Error deleting document: ${res.error}`)
      }
    })
  }

  // Download PDF with baked highlights and markings (supports Web Share API on mobile)
  const handleDownload = async () => {
    if (!pdfDoc) return
    setIsDownloading(true)

    try {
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

        // Draw texts
        pageData.texts.forEach((textItem) => {
          ctx.save()
          ctx.font = `600 ${textItem.fontSize * scale}px sans-serif`
          ctx.fillStyle = textItem.color
          ctx.fillText(textItem.text, textItem.x * scale, (textItem.y + textItem.fontSize) * scale)
          ctx.restore()
        })

        // Export overlay to PNG data URL and embed in PDF
        const pngDataUrl = exportCanvas.toDataURL('image/png')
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
      const cleanTitle = doc.title.replace(/[^\w\s-]/g, '').trim() || 'document'
      const filename = `${cleanTitle}-highlighted.pdf`
      const pdfFile = new File([new Uint8Array(modifiedPdfBytes)], filename, { type: 'application/pdf' })

      // Check for Web Share API support on mobile (native share sheet)
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        try {
          await navigator.share({
            files: [pdfFile],
            title: doc.title,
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
      URL.revokeObjectURL(blobUrl)
    } catch (err: unknown) {
      console.error('Error exporting annotated PDF:', err)
      alert(err instanceof Error ? err.message : 'Failed to export annotated PDF')
    } finally {
      setIsDownloading(false)
    }
  }

  // Toggle Mute
  const handleToggleMute = () => {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    soundManager.setMuted(nextMuted)
  }

  // Handle color change
  const handleHighlighterColorChange = (color: HighlighterColor) => {
    setHighlighterColor(color)
  }

  // Zoom Fit to Width
  const handleZoomFitWidth = useCallback(async () => {
    if (!containerRef.current || !pdfDoc) return
    try {
      const page = await pdfDoc.getPage(currentPage)
      const unscaledViewport = page.getViewport({ scale: 1.0 })
      const unscaledWidth = unscaledViewport.width
      if (!unscaledWidth || unscaledWidth <= 0) return

      const container = containerRef.current
      const style = window.getComputedStyle(container)
      const paddingX =
        (parseFloat(style.paddingLeft) || 16) + (parseFloat(style.paddingRight) || 16)
      const availableWidth = container.clientWidth - paddingX - 8

      if (availableWidth > 0) {
        const targetZoom = Math.min(3.0, Math.max(0.5, availableWidth / unscaledWidth))
        setZoom(Math.round(targetZoom * 100) / 100)
      }
    } catch (err) {
      console.error('Error calculating fit to width zoom:', err)
    }
  }, [pdfDoc, currentPage])

  // Back button guard
  const handleBack = () => {
    if (isDirty) {
      setUnsavedLeaveOpen(true)
    } else {
      router.push('/highlight')
    }
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-7.5rem)] w-full max-w-full min-w-0 gap-2 overflow-hidden">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b pb-2 shrink-0">
        {/* Back and Title */}
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            className="gap-1 shrink-0 px-2 sm:px-3"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          <div className="flex items-center gap-1.5 min-w-0">
            {isEditingTitle ? (
              <div className="flex items-center gap-1.5">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRename()
                    if (e.key === 'Escape') {
                      setTitle(doc.title)
                      setIsEditingTitle(false)
                    }
                  }}
                  className="h-8 text-sm sm:text-base font-semibold w-40 sm:w-64"
                  autoFocus
                />
                <Button size="xs" onClick={handleRename}>
                  Save
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1 group min-w-0">
                <h1 className="truncate text-base sm:text-lg font-bold tracking-tight max-w-[120px] xs:max-w-[170px] sm:max-w-xs md:max-w-md">
                  {doc.title}
                </h1>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setIsEditingTitle(true)}
                  className="opacity-60 hover:opacity-100 shrink-0"
                  title="Rename document"
                >
                  <Pencil className="size-3.5" />
                </Button>
              </div>
            )}

            {/* Unsaved Changes Indicator */}
            {isDirty && (
              <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span className="hidden xs:inline">Unsaved</span>
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons: Save, Download, More (Mobile) / Delete */}
        <div className="flex items-center gap-1.5">
          {/* Save Button */}
          <Button
            variant={isDirty ? 'default' : 'outline'}
            size="sm"
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className="gap-1.5 h-8 text-xs sm:text-sm"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : saveSuccess ? (
              <Check className="size-3.5 text-green-500" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>{isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save'}</span>
          </Button>

          {/* Desktop Download Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            disabled={isDownloading || pdfLoading}
            className="hidden md:flex gap-1.5 h-8"
            title="Download PDF with highlights and drawings"
          >
            {isDownloading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            <span>{isDownloading ? 'Baking...' : 'Download PDF'}</span>
          </Button>

          {/* Desktop Delete Button */}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setDeleteConfirmOpen(true)}
            title="Delete PDF"
            className="hidden md:flex text-destructive hover:bg-destructive/10 hover:text-destructive size-8"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>

          {/* Mobile Overflow Menu */}
          <div className="flex md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon-sm" className="size-8" />
                }
              >
                <MoreVertical className="size-4" />
                <span className="sr-only">More options</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={handleDownload}
                  disabled={isDownloading || pdfLoading}
                >
                  <Download className="size-4 mr-2" />
                  <span>Download / Share</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleZoomFitWidth}>
                  <Maximize2 className="size-4 mr-2" />
                  <span>Fit to Width</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    setViewMode(viewMode === 'continuous' ? 'single' : 'continuous')
                  }
                >
                  {viewMode === 'continuous' ? (
                    <>
                      <FileText className="size-4 mr-2" />
                      <span>Single Page View</span>
                    </>
                  ) : (
                    <>
                      <ScrollText className="size-4 mr-2" />
                      <span>Continuous View</span>
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsEditingTitle(true)}>
                  <Pencil className="size-4 mr-2" />
                  <span>Rename</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleClearPage}>
                  <RotateCcw className="size-4 mr-2" />
                  <span>Clear Page Markings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setDeleteConfirmOpen(true)}
                  variant="destructive"
                >
                  <Trash2 className="size-4 mr-2 text-destructive" />
                  <span>Delete Document</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Floating Toolbar (Desktop: Top sticky; Mobile: Floating Bottom dock) */}
      <div className="z-20 w-full max-w-full min-w-0 shrink-0">
        <AnnotatorToolbar
          currentTool={currentTool}
          onToolChange={setCurrentTool}
          highlighterColor={highlighterColor}
          onHighlighterColorChange={handleHighlighterColorChange}
          highlighterMode={highlighterMode}
          onHighlighterModeChange={setHighlighterMode}
          penColor={penColor}
          onPenColorChange={setPenColor}
          penWidth={penWidth}
          onPenWidthChange={setPenWidth}
          textSize={textSize}
          onTextSizeChange={setTextSize}
          textColor={textColor}
          onTextColorChange={setTextColor}
          currentPage={currentPage}
          numPages={numPages}
          onPageChange={handlePageChange}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          zoom={zoom}
          onZoomChange={setZoom}
          onZoomFitWidth={handleZoomFitWidth}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < history.length - 1}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClearPage={handleClearPage}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      </div>

      {/* PDF Viewport Area with dedicated scrollbars & centered content (extra bottom padding for mobile toolbar) */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 w-full max-w-full min-w-0 overflow-auto rounded-xl border bg-muted/20 p-2 sm:p-4 pb-28 md:p-8 md:pb-8 flex touch-pan-x touch-pan-y"
      >
        {/* Scoped CSS for PDF Text Layer */}
        <style>{`
          .pdf-text-layer {
            color: transparent !important;
            -webkit-text-fill-color: transparent !important;
            position: absolute;
            inset: 0;
            overflow: hidden;
            line-height: 1;
          }
          .pdf-text-layer span,
          .pdf-text-layer br {
            color: transparent !important;
            -webkit-text-fill-color: transparent !important;
            position: absolute !important;
            white-space: pre !important;
            cursor: text !important;
            transform-origin: 0% 0% !important;
            font-size: calc(var(--total-scale-factor, 1) * var(--font-height, 12px)) !important;
            transform: rotate(var(--rotate, 0deg)) scaleX(var(--scale-x, 1)) !important;
            -webkit-user-select: text !important;
            user-select: text !important;
          }
          .pdf-text-layer ::selection {
            background: var(--selection-color, rgba(253, 224, 71, 0.45));
            color: transparent !important;
            -webkit-text-fill-color: transparent !important;
          }
          .pdf-text-layer ::-moz-selection {
            background: var(--selection-color, rgba(253, 224, 71, 0.45));
            color: transparent !important;
            -webkit-text-fill-color: transparent !important;
          }
        `}</style>

        {pdfLoading && (
          <div className="m-auto flex flex-col items-center justify-center gap-3 py-32 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Loading PDF document...</p>
          </div>
        )}

        {pdfError && (
          <div className="m-auto flex flex-col items-center justify-center gap-3 py-32 text-destructive">
            <AlertCircle className="size-8" />
            <p className="text-sm font-medium">{pdfError}</p>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        )}

        {!pdfLoading && !pdfError && pdfDoc && (
          <div
            ref={pagesWrapperRef}
            className="m-auto flex flex-col items-center justify-start transition-transform origin-top shrink-0"
          >
            {viewMode === 'continuous' ? (
              <div className="flex flex-col items-center justify-start gap-6 sm:gap-8 py-2 sm:py-4 shrink-0">
                {Array.from({ length: numPages }, (_, i) => i + 1).map((pNum) => (
                  <PdfPageView
                    key={pNum}
                    pageNumber={pNum}
                    totalNumPages={numPages}
                    pdfDoc={pdfDoc}
                    zoom={zoom}
                    pageAnnotations={getPageAnnotations(pNum)}
                    currentTool={currentTool}
                    highlighterColor={highlighterColor}
                    highlighterMode={highlighterMode}
                    isContinuous={true}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onCanvasClick={handleCanvasClick}
                    onEditText={handleEditText}
                    onDeleteText={handleDeleteText}
                    onTextLayerPointerDown={handleTextLayerPointerDown}
                    onVisible={handlePageVisible}
                    scrollContainerRef={containerRef}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center shrink-0 py-2 sm:py-4">
                <PdfPageView
                  key={currentPage}
                  pageNumber={currentPage}
                  totalNumPages={numPages}
                  pdfDoc={pdfDoc}
                  zoom={zoom}
                  pageAnnotations={getPageAnnotations(currentPage)}
                  currentTool={currentTool}
                  highlighterColor={highlighterColor}
                  highlighterMode={highlighterMode}
                  isContinuous={false}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onCanvasClick={handleCanvasClick}
                  onEditText={handleEditText}
                  onDeleteText={handleDeleteText}
                  onTextLayerPointerDown={handleTextLayerPointerDown}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile-Friendly Text Note Editor Modal */}
      <Dialog
        open={noteModal !== null}
        onOpenChange={(open) => {
          if (!open) setNoteModal(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {noteModal?.textId ? 'Edit Note' : 'Add Note'}
            </DialogTitle>
            <DialogDescription>
              Write your note and adjust text styling.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <textarea
              value={noteModal?.text ?? ''}
              onChange={(e) =>
                setNoteModal((prev) => (prev ? { ...prev, text: e.target.value } : null))
              }
              placeholder="Type your note here..."
              rows={3}
              className="w-full rounded-lg border bg-background p-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              autoFocus
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {/* Font Size Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium">Size:</span>
                {[14, 18, 24].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setNoteModal((prev) => (prev ? { ...prev, fontSize: sz } : null))
                    }
                    className={`h-7 px-2.5 rounded text-xs font-semibold border ${
                      noteModal?.fontSize === sz
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    {sz}px
                  </button>
                ))}
              </div>

              {/* Color Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium">Color:</span>
                {['#000000', '#dc2626', '#2563eb', '#16a34a', '#9333ea'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setNoteModal((prev) => (prev ? { ...prev, color: c } : null))
                    }
                    className={`size-6 rounded-full border transition-transform active:scale-95 ${
                      noteModal?.color === c ? 'ring-2 ring-primary ring-offset-1' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between gap-2">
            {noteModal?.textId ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (noteModal?.pageNumber && noteModal?.textId) {
                    handleDeleteText(noteModal.pageNumber, noteModal.textId)
                  }
                  setNoteModal(null)
                }}
                className="text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <Trash2 className="size-3.5 mr-1" /> Delete Note
              </Button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNoteModal(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (!noteModal) return
                  const { pageNumber, textId, text, x, y, color, fontSize } = noteModal
                  if (!text.trim()) {
                    if (textId) {
                      handleDeleteText(pageNumber, textId)
                    }
                    setNoteModal(null)
                    return
                  }

                  const pageData = getPageAnnotations(pageNumber)
                  let updatedTexts: TextAnnotation[] = []

                  if (textId) {
                    updatedTexts = pageData.texts.map((t) =>
                      t.id === textId ? { ...t, text: text.trim(), color, fontSize } : t
                    )
                  } else {
                    const newText: TextAnnotation = {
                      id: crypto.randomUUID(),
                      x,
                      y,
                      text: text.trim(),
                      color,
                      fontSize,
                    }
                    updatedTexts = [...pageData.texts, newText]
                  }

                  const nextAnnotations = annotations.some((p) => p.pageNumber === pageNumber)
                    ? annotations.map((p) =>
                        p.pageNumber === pageNumber ? { ...p, texts: updatedTexts } : p
                      )
                    : [...annotations, { pageNumber, strokes: [], texts: updatedTexts }]

                  updateAnnotationsState(nextAnnotations)
                  setNoteModal(null)
                }}
                disabled={!noteModal?.text?.trim()}
              >
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved Changes Leave Confirmation Modal */}
      <Dialog open={unsavedLeaveOpen} onOpenChange={setUnsavedLeaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved highlights and notes on this document. If you leave now, your recent markings will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              onClick={() => setUnsavedLeaveOpen(false)}
            >
              Keep Editing
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setIsDirty(false)
                setUnsavedLeaveOpen(false)
                router.push('/highlight')
              }}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30"
            >
              Leave Without Saving
            </Button>
            <Button
              onClick={async () => {
                await saveDocumentAnnotations(doc.id, annotations)
                setIsDirty(false)
                setUnsavedLeaveOpen(false)
                router.push('/highlight')
              }}
            >
              Save & Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete &ldquo;{doc.title}&rdquo;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              className="gap-1.5 hover:bg-red-700 dark:hover:bg-red-600 hover:shadow-md transition-all active:scale-[0.98]"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />
                  Delete Document
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
