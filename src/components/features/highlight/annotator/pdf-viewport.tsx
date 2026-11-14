'use client'

import * as React from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import {
  PageAnnotations,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
} from '@/src/types/highlight'
import { PdfPageView } from './pdf-page-view'
import { TextNoteModalState } from './annotator-dialogs'
import { Button } from '@/src/components/ui/button'
import { Loader2, AlertCircle } from 'lucide-react'

interface PdfViewportProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  pagesWrapperRef: React.RefObject<HTMLDivElement | null>
  pdfLoading: boolean
  pdfError: string | null
  pdfDoc: pdfjsLib.PDFDocumentProxy | null
  numPages: number
  currentPage: number
  zoom: number
  viewMode: 'single' | 'continuous'
  currentTool: ToolType
  highlighterColor: HighlighterColor
  highlighterMode: HighlighterMode
  activeNoteEditor?: TextNoteModalState | null
  onChangeNoteEditor?: React.Dispatch<React.SetStateAction<TextNoteModalState | null>>
  onSaveTextNote?: () => void
  getPageAnnotations: (pageNumber: number) => PageAnnotations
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
  onPageVisible: (pageNumber: number) => void
}

export function PdfViewport({
  containerRef,
  pagesWrapperRef,
  pdfLoading,
  pdfError,
  pdfDoc,
  numPages,
  currentPage,
  zoom,
  viewMode,
  currentTool,
  highlighterColor,
  highlighterMode,
  activeNoteEditor,
  onChangeNoteEditor,
  onSaveTextNote,
  getPageAnnotations,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCanvasClick,
  onEditText,
  onDeleteText,
  onMoveText,
  onTextLayerPointerDown,
  onPageVisible,
}: PdfViewportProps) {
  const pagesToRender =
    viewMode === 'continuous'
      ? Array.from({ length: numPages }, (_, i) => i + 1)
      : [currentPage]

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 w-full max-w-full min-w-0 overflow-auto rounded-xl border bg-muted/20 p-2 sm:p-4 md:p-8 flex touch-pan-x touch-pan-y"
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
          <div className="flex flex-col items-center justify-start gap-6 sm:gap-8 py-2 sm:py-4 shrink-0">
            {pagesToRender.map((pNum) => (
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
                isContinuous={viewMode === 'continuous'}
                activeNoteEditor={activeNoteEditor}
                onChangeNoteEditor={onChangeNoteEditor}
                onSaveTextNote={onSaveTextNote}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onCanvasClick={onCanvasClick}
                onEditText={onEditText}
                onDeleteText={onDeleteText}
                onMoveText={onMoveText}
                onTextLayerPointerDown={onTextLayerPointerDown}
                onVisible={viewMode === 'continuous' ? onPageVisible : undefined}
                scrollContainerRef={containerRef}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

