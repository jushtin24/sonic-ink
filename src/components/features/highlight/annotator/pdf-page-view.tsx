'use client'

import * as React from 'react'
import { useEffect, useRef, useState, useCallback } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import {
  PageAnnotations,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { drawStrokesOnCanvas, TEXT_PRESET_COLORS } from './annotator-utils'
import { TextNoteModalState } from './annotator-dialogs'
import {
  ColorPicker,
  ColorPickerTrigger,
  ColorPickerContent,
  ColorPickerSwatch,
} from '@/src/components/reui/color-picker'
import {
  Trash2,
  GripVertical,
  Check,
  X,
  MessageSquare,
  Type,
  Pipette,
} from 'lucide-react'
import { cn } from 'cn'

export interface PdfPageViewProps {
  pageNumber: number
  totalNumPages: number
  pdfDoc: pdfjsLib.PDFDocumentProxy
  zoom: number
  pageAnnotations: PageAnnotations
  currentTool: ToolType
  highlighterColor: HighlighterColor
  highlighterMode: HighlighterMode
  isContinuous: boolean
  activeNoteEditor?: TextNoteModalState | null
  onChangeNoteEditor?: React.Dispatch<React.SetStateAction<TextNoteModalState | null>>
  onSaveTextNote?: () => void
  onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => void
  onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>, pageNumber: number) => void
  onPointerUp: (e?: React.PointerEvent<HTMLCanvasElement>) => void
  onCanvasClick: (e: React.MouseEvent<HTMLCanvasElement>, pageNumber: number) => void
  onEditText: (
    pageNumber: number,
    textId: string,
    currentText: string,
    currentItem?: TextAnnotation
  ) => void
  onDeleteText: (pageNumber: number, textId: string) => void
  onMoveText?: (pageNumber: number, textId: string, newX: number, newY: number) => void
  onTextLayerPointerDown: (
    e?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => void
  onVisible?: (pageNumber: number) => void
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}

export const PdfPageView = React.memo(function PdfPageView({
  pageNumber,
  totalNumPages,
  pdfDoc,
  zoom,
  pageAnnotations,
  currentTool,
  highlighterColor,
  highlighterMode,
  isContinuous,
  activeNoteEditor,
  onChangeNoteEditor,
  onSaveTextNote,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCanvasClick,
  onEditText,
  onDeleteText,
  onMoveText,
  onTextLayerPointerDown,
  onVisible,
  scrollContainerRef,
}: PdfPageViewProps) {
  const pageContainerRef = useRef<HTMLDivElement | null>(null)
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const annotCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const textLayerRef = useRef<HTMLDivElement | null>(null)
  const highlighterColorRef = useRef(highlighterColor)
  const editorTextareaRef = useRef<HTMLTextAreaElement | null>(null)

  const [isNearViewport, setIsNearViewport] = useState<boolean>(
    !isContinuous || pageNumber <= 3
  )
  const effectiveNearViewport = !isContinuous || isNearViewport
  const [pageBaseSize, setPageBaseSize] = useState<{ width: number; height: number }>({
    width: 612,
    height: 792,
  })
  const [draggingNote, setDraggingNote] = useState<{
    id: string
    x: number
    y: number
  } | null>(null)
  const dragStateRef = useRef<{
    id: string
    startClientX: number
    startClientY: number
    initialX: number
    initialY: number
    currentX: number
    currentY: number
    hasMoved: boolean
  } | null>(null)
  const isMovingEditorRef = useRef<{
    startClientX: number
    startClientY: number
    initialX: number
    initialY: number
  } | null>(null)

  const isEditingOnThisPage = activeNoteEditor?.pageNumber === pageNumber

  useEffect(() => {
    if (isEditingOnThisPage && editorTextareaRef.current) {
      const el = editorTextareaRef.current
      el.focus()
      const len = el.value.length
      el.setSelectionRange(len, len)
    }
  }, [isEditingOnThisPage, activeNoteEditor?.textId])

  useEffect(() => {
    highlighterColorRef.current = highlighterColor
  }, [highlighterColor])

  // Proximity observer for lazy rendering & memory release on large PDFs
  useEffect(() => {
    if (!isContinuous) return
    const el = pageContainerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsNearViewport(true)
          } else if (totalNumPages > 15) {
            setIsNearViewport(false)
          }
        }
      },
      {
        root: scrollContainerRef?.current || null,
        rootMargin: '800px 0px',
        threshold: 0,
      }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [isContinuous, totalNumPages, scrollContainerRef])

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
    if (!canvas || canvas.width === 0 || canvas.height === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    drawStrokesOnCanvas(ctx, pageAnnotations?.strokes || [], zoom)
  }, [pageAnnotations?.strokes, zoom])

  const redrawAnnotationsRef = useRef(redrawAnnotations)
  useEffect(() => {
    redrawAnnotationsRef.current = redrawAnnotations
  }, [redrawAnnotations])

  useEffect(() => {
    if (effectiveNearViewport) {
      redrawAnnotations()
    }
  }, [effectiveNearViewport, redrawAnnotations])

  // Update selection highlight color on text layer without re-rendering PDF
  useEffect(() => {
    if (textLayerRef.current) {
      textLayerRef.current.style.setProperty(
        '--selection-color',
        `${HIGHLIGHTER_SOUND_MAP[highlighterColor].hex}66`
      )
    }
  }, [highlighterColor])

  // Render base PDF canvas and textLayer (decoupled from annotation strokes!)
  useEffect(() => {
    const pdfCanvas = pdfCanvasRef.current
    const annotCanvas = annotCanvasRef.current
    const textContainer = textLayerRef.current

    if (!effectiveNearViewport) {
      if (pdfCanvas) {
        pdfCanvas.width = 0
        pdfCanvas.height = 0
      }
      if (annotCanvas) {
        annotCanvas.width = 0
        annotCanvas.height = 0
      }
      if (textContainer) {
        textContainer.innerHTML = ''
      }
      return
    }

    let renderTask: pdfjsLib.RenderTask | null = null
    let activeTextLayer: pdfjsLib.TextLayer | null = null
    let cancelled = false

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled) return
        const baseViewport = page.getViewport({ scale: 1 })
        setPageBaseSize({ width: baseViewport.width, height: baseViewport.height })
        const viewport = page.getViewport({ scale: zoom })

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

        redrawAnnotationsRef.current()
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
  }, [pdfDoc, pageNumber, zoom, effectiveNearViewport])

  const isHighlighterTextMode = currentTool === 'highlighter' && highlighterMode === 'text'
  const isPanMode = currentTool === 'select'
  const canInteractWithTextNotes = currentTool === 'text' || currentTool === 'select'

  const handleNotePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TextAnnotation
  ) => {
    if (e.pointerType === 'touch' && !e.isPrimary) return

    if (currentTool === 'eraser') {
      e.stopPropagation()
      onDeleteText(pageNumber, item.id)
      return
    }

    if (!canInteractWithTextNotes) return

    e.stopPropagation()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}

    dragStateRef.current = {
      id: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialX: item.x,
      initialY: item.y,
      currentX: item.x,
      currentY: item.y,
      hasMoved: false,
    }
  }

  const handleNotePointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TextAnnotation
  ) => {
    const state = dragStateRef.current
    if (!state || state.id !== item.id) return

    const dxPx = e.clientX - state.startClientX
    const dyPx = e.clientY - state.startClientY

    if (!state.hasMoved && Math.hypot(dxPx, dyPx) < 4) {
      return
    }

    state.hasMoved = true
    const elWidthUnscaled = e.currentTarget.offsetWidth / zoom
    const elHeightUnscaled = e.currentTarget.offsetHeight / zoom
    const maxX = Math.max(8, pageBaseSize.width - Math.min(elWidthUnscaled, pageBaseSize.width - 16) - 6)
    const maxY = Math.max(8, pageBaseSize.height - Math.min(elHeightUnscaled, pageBaseSize.height - 16) - 6)

    const nextX = Math.max(6, Math.min(maxX, state.initialX + dxPx / zoom))
    const nextY = Math.max(6, Math.min(maxY, state.initialY + dyPx / zoom))

    state.currentX = nextX
    state.currentY = nextY
    setDraggingNote({ id: item.id, x: nextX, y: nextY })
  }

  const handleNotePointerUp = (
    e: React.PointerEvent<HTMLDivElement>,
    item: TextAnnotation
  ) => {
    const state = dragStateRef.current
    if (!state || state.id !== item.id) return

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {}

    dragStateRef.current = null
    setDraggingNote(null)

    if (state.hasMoved) {
      onMoveText?.(pageNumber, item.id, state.currentX, state.currentY)
    } else {
      onEditText(pageNumber, item.id, item.text, item)
    }
  }

  const handleEditorDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeNoteEditor || !onChangeNoteEditor) return
    e.stopPropagation()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    isMovingEditorRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialX: activeNoteEditor.x,
      initialY: activeNoteEditor.y,
    }
  }

  const handleEditorDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const moveState = isMovingEditorRef.current
    if (!moveState || !onChangeNoteEditor) return
    const dx = (e.clientX - moveState.startClientX) / zoom
    const dy = (e.clientY - moveState.startClientY) / zoom
    const nextX = Math.max(8, Math.min(pageBaseSize.width - 60, moveState.initialX + dx))
    const nextY = Math.max(8, Math.min(pageBaseSize.height - 40, moveState.initialY + dy))
    onChangeNoteEditor((prev) => (prev ? { ...prev, x: nextX, y: nextY } : null))
  }

  const handleEditorDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMovingEditorRef.current) return
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {}
    isMovingEditorRef.current = null
  }

  return (
    <div
      ref={pageContainerRef}
      id={`pdf-page-${pageNumber}`}
      data-page-number={pageNumber}
      className="flex flex-col items-center shrink-0"
    >
      <div
        className="relative shadow-2xl rounded-sm bg-white overflow-hidden transition-all shrink-0"
        style={{
          width: `${pageBaseSize.width * zoom}px`,
          height: `${pageBaseSize.height * zoom}px`,
        }}
      >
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
              currentTool === 'pen' || currentTool === 'highlighter'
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
        <div className="absolute inset-0 pointer-events-none z-30 overflow-visible">
          {(pageAnnotations?.texts || []).map((item) => {
            if (isEditingOnThisPage && activeNoteEditor?.textId === item.id) {
              return null
            }

            const isDraggingThis = draggingNote?.id === item.id
            const displayX = isDraggingThis ? draggingNote.x : item.x
            const displayY = isDraggingThis ? draggingNote.y : item.y
            const noteStyle = item.style ?? 'pill'
            const maxAllowedWidthPx = Math.max(120, (pageBaseSize.width - displayX - 10) * zoom)

            return (
              <div
                key={item.id}
                onPointerDown={(e) => handleNotePointerDown(e, item)}
                onPointerMove={(e) => handleNotePointerMove(e, item)}
                onPointerUp={(e) => handleNotePointerUp(e, item)}
                onPointerCancel={(e) => handleNotePointerUp(e, item)}
                className={cn(
                  'absolute group/item flex items-start gap-1 select-none touch-none transition-shadow',
                  canInteractWithTextNotes || currentTool === 'eraser'
                    ? 'pointer-events-auto'
                    : 'pointer-events-none',
                  currentTool === 'eraser'
                    ? 'cursor-cell hover:ring-2 hover:ring-destructive/70 rounded'
                    : canInteractWithTextNotes
                    ? isDraggingThis
                      ? 'cursor-grabbing ring-2 ring-primary shadow-lg scale-[1.02] z-40'
                      : 'cursor-grab hover:ring-1 hover:ring-primary/80'
                    : '',
                  noteStyle === 'pill'
                    ? 'rounded-md bg-white/92 dark:bg-zinc-900/92 px-2 py-1 shadow-sm border border-zinc-300/80 dark:border-zinc-700/80 backdrop-blur-xs'
                    : 'rounded px-1 py-0.5 hover:bg-background/40'
                )}
                style={{
                  left: `${displayX * zoom}px`,
                  top: `${displayY * zoom}px`,
                  fontSize: `${item.fontSize * zoom}px`,
                  lineHeight: 1.35,
                  color: item.color,
                  maxWidth: `${maxAllowedWidthPx}px`,
                }}
                title={
                  canInteractWithTextNotes
                    ? 'Drag to move • Click to edit'
                    : undefined
                }
              >
                {canInteractWithTextNotes && (
                  <GripVertical className="size-3.5 shrink-0 mt-0.5 text-muted-foreground/60 opacity-0 group-hover/item:opacity-100 transition-opacity -ml-1 hidden sm:block" />
                )}
                <span className="font-semibold whitespace-pre-wrap wrap-break-word">
                  {item.text}
                </span>
                {canInteractWithTextNotes && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteText(pageNumber, item.id)
                    }}
                    className="opacity-0 group-hover/item:opacity-100 rounded hover:bg-destructive/15 p-0.5 text-destructive ml-0.5 shrink-0 transition-opacity hidden sm:block"
                    title="Delete note"
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </button>
                )}
              </div>
            )
          })}

          {/* Inline Floating Text Note Editor */}
          {isEditingOnThisPage && activeNoteEditor && onChangeNoteEditor && onSaveTextNote && (
            <div
              className="absolute pointer-events-auto z-50 flex flex-col gap-1.5 rounded-xl border bg-background/95 p-2 shadow-xl ring-1 ring-primary/30 backdrop-blur-md animate-in fade-in zoom-in-95 duration-100"
              style={{
                left: `${Math.max(
                  8,
                  Math.min(
                    activeNoteEditor.x * zoom,
                    Math.max(8, pageBaseSize.width * zoom - 268)
                  )
                )}px`,
                top: `${Math.max(
                  8,
                  Math.min(
                    activeNoteEditor.y * zoom,
                    Math.max(8, pageBaseSize.height * zoom - 150)
                  )
                )}px`,
                minWidth: '240px',
                maxWidth: `${Math.max(
                  240,
                  Math.min(360, pageBaseSize.width * zoom - 16)
                )}px`,
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle & Compact Formatting Header */}
              <div className="flex items-center justify-between gap-1.5 border-b pb-1.5">
                <div
                  onPointerDown={handleEditorDragStart}
                  onPointerMove={handleEditorDragMove}
                  onPointerUp={handleEditorDragEnd}
                  onPointerCancel={handleEditorDragEnd}
                  className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground cursor-grab active:cursor-grabbing select-none touch-none px-1 py-0.5 rounded hover:bg-muted/60"
                  title="Drag to position note on page"
                >
                  <GripVertical className="size-3.5 text-primary/80" />
                  <span>{activeNoteEditor.textId ? 'Edit Note' : 'New Note'}</span>
                </div>

                <div className="flex items-center gap-1">
                  {/* Pill vs Plain Toggle */}
                  <div className="flex items-center rounded-md bg-muted/60 p-0.5 border text-[10px] font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeNoteEditor((prev) =>
                          prev ? { ...prev, style: 'pill' } : null
                        )
                      }
                      className={cn(
                        'flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-all cursor-pointer',
                        activeNoteEditor.style === 'pill'
                          ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                      title="Callout Pill background"
                    >
                      <MessageSquare className="size-2.5" />
                      Pill
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeNoteEditor((prev) =>
                          prev ? { ...prev, style: 'plain' } : null
                        )
                      }
                      className={cn(
                        'flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-all cursor-pointer',
                        activeNoteEditor.style === 'plain'
                          ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                      title="Plain transparent text"
                    >
                      <Type className="size-2.5" />
                      Plain
                    </button>
                  </div>

                  {/* Font Size Picker */}
                  <div className="flex items-center rounded-md bg-muted/60 p-0.5 border text-[10px] font-semibold">
                    {[14, 18, 24].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          onChangeNoteEditor((prev) =>
                            prev ? { ...prev, fontSize: sz } : null
                          )
                        }
                        className={cn(
                          'px-1.5 py-0.5 rounded transition-all cursor-pointer',
                          activeNoteEditor.fontSize === sz
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Auto-sizing Textarea */}
              <textarea
                ref={editorTextareaRef}
                value={activeNoteEditor.text}
                onChange={(e) =>
                  onChangeNoteEditor((prev) =>
                    prev ? { ...prev, text: e.target.value } : null
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                    onChangeNoteEditor(null)
                  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
                    e.preventDefault()
                    e.stopPropagation()
                    onSaveTextNote()
                  }
                }}
                placeholder="Type note... (Enter to save, Shift+Enter for new line)"
                rows={2}
                className={cn(
                  'w-full rounded-lg border p-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary font-semibold resize-y [field-sizing:content] h-auto min-h-[2.75lh] max-h-[8lh]',
                  activeNoteEditor.style === 'pill'
                    ? 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700'
                    : 'bg-muted/20 border-dashed border-border'
                )}
                style={{
                  color: activeNoteEditor.color,
                  fontSize: `${Math.max(13, Math.min(24, activeNoteEditor.fontSize))}px`,
                  lineHeight: 1.35,
                }}
              />

              {/* Footer: Color Swatches + Actions */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1">
                  {TEXT_PRESET_COLORS.map((c) => {
                    const isSelected =
                      activeNoteEditor.color.toLowerCase() === c.toLowerCase()
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          onChangeNoteEditor((prev) =>
                            prev ? { ...prev, color: c } : null
                          )
                        }
                        className={cn(
                          'size-4.5 rounded-full border transition-transform active:scale-90 cursor-pointer',
                          isSelected
                            ? 'ring-2 ring-primary ring-offset-1 ring-offset-background scale-110'
                            : 'opacity-80 hover:opacity-100'
                        )}
                        style={{ backgroundColor: c }}
                        title={`Color: ${c}`}
                      />
                    )
                  })}

                  <ColorPicker
                    value={activeNoteEditor.color}
                    onValueChange={(val) => {
                      if (val) {
                        onChangeNoteEditor((prev) =>
                          prev ? { ...prev, color: val } : null
                        )
                      }
                    }}
                    swatches={TEXT_PRESET_COLORS}
                  >
                    <ColorPickerTrigger
                      variant="ghost"
                      size="icon-xs"
                      title="Custom text color"
                      className="relative flex size-5 cursor-pointer items-center justify-center rounded-full border border-border p-0 overflow-hidden transition-transform hover:scale-110"
                    >
                      <ColorPickerSwatch shape="circle" className="size-full" />
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                        <Pipette className="size-2.5 text-white drop-shadow-xs" />
                      </span>
                    </ColorPickerTrigger>
                    <ColorPickerContent align="start" />
                  </ColorPicker>
                </div>

                <div className="flex items-center gap-1">
                  {activeNoteEditor.textId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeNoteEditor.textId) {
                          onDeleteText(pageNumber, activeNoteEditor.textId)
                        }
                        onChangeNoteEditor(null)
                      }}
                      className="inline-flex items-center justify-center size-6 rounded-md text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                      title="Delete note"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onChangeNoteEditor(null)}
                    className="inline-flex items-center justify-center size-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    title="Cancel (Esc)"
                  >
                    <X className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onSaveTextNote}
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground shadow-2xs hover:bg-primary/90 active:scale-95 transition-all cursor-pointer"
                    title="Save note (Enter)"
                  >
                    <Check className="size-3" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {isContinuous && totalNumPages > 1 && (
        <span className="mt-2 text-xs font-medium text-muted-foreground select-none">
          Page {pageNumber} of {totalNumPages}
        </span>
      )}
    </div>
  )
})

