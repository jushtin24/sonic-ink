'use client'

import * as React from 'react'
import { useEffect, useRef, useCallback } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import {
  PageAnnotations,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { drawStrokesOnCanvas } from './annotator-utils'
import { Trash2 } from 'lucide-react'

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
  onTextLayerPointerDown: (
    e?: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>
  ) => void
  onVisible?: (pageNumber: number) => void
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}

export function PdfPageView({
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

