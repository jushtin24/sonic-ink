'use client'

import * as React from 'react'
import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  HighlightDocument,
  TextAnnotation,
  ToolType,
  HighlighterColor,
  HighlighterMode,
} from '@/src/types/highlight'
import {
  saveDocumentAnnotations,
  updateHighlightDocument,
  deleteHighlightDocument,
} from '@/src/app/actions/highlight'
import { soundManager } from './sound-manager'
import { exportAnnotatedPdf } from './pdf-export'
import { usePdfDocument } from './use-pdf-document'
import { usePdfDrawing } from './use-pdf-drawing'
import { PdfViewport } from './pdf-viewport'
import { AnnotatorHeader } from './annotator-header'
import { AnnotatorDialogs, TextNoteModalState } from './annotator-dialogs'
import { AnnotatorToolbar, AnnotatorToolbarProps } from './toolbar/annotator-toolbar'

interface PdfAnnotatorProps {
  document: HighlightDocument
  signedUrl: string
}

export function PdfAnnotator({ document: initialDoc, signedUrl }: PdfAnnotatorProps) {
  const router = useRouter()
  const [doc, setDoc] = useState<HighlightDocument>(initialDoc)
  const [title, setTitle] = useState(initialDoc.title)
  const [isEditingTitle, setIsEditingTitle] = useState(false)

  // Tool states
  const [currentTool, setCurrentTool] = useState<ToolType>('highlighter')
  const [highlighterColor, setHighlighterColor] = useState<HighlighterColor>('yellow')
  const [highlighterMode, setHighlighterMode] = useState<HighlighterMode>('text')
  const [penColor, setPenColor] = useState<string>('#000000')
  const [penWidth, setPenWidth] = useState<number>(3)
  const [textSize, setTextSize] = useState<number>(18)
  const [textColor, setTextColor] = useState<string>('#000000')
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const [volume, setVolume] = useState<number>(50)

  // Modals & Transitions
  const [noteModal, setNoteModal] = useState<TextNoteModalState | null>(null)
  const [isSaving, startSaveTransition] = useTransition()
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()
  const [unsavedLeaveOpen, setUnsavedLeaveOpen] = useState(false)

  const {
    pdfDoc, numPages, currentPage, pdfLoading, pdfError, zoom, setZoom,
    viewMode, setViewMode, containerRef, pagesWrapperRef,
    handleZoomFitWidth, handlePageVisible, handlePageChange,
  } = usePdfDocument(signedUrl)

  const {
    annotations, isDirty, setIsDirty, canUndo, canRedo,
    getPageAnnotations, updateAnnotationsState, handleUndo, handleRedo,
    handleClearPage, handleDeleteText, handleTextLayerPointerDown,
    handlePointerDown, handlePointerMove, handlePointerUp,
  } = usePdfDrawing({
    initialAnnotations: initialDoc.annotations || [],
    currentTool, highlighterColor, highlighterMode, penColor, penWidth, zoom, currentPage,
  })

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

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>, pageNumber: number) => {
    if (currentTool !== 'text') return
    const rect = e.currentTarget.getBoundingClientRect()
    setNoteModal({
      pageNumber, textId: null, text: '',
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
      color: textColor, fontSize: textSize,
    })
  }

  const handleEditText = (
    pageNumber: number, textId: string, currentVal: string, currentItem?: TextAnnotation
  ) => {
    setNoteModal({
      pageNumber, textId, text: currentVal,
      x: currentItem?.x ?? 0, y: currentItem?.y ?? 0,
      color: currentItem?.color ?? textColor,
      fontSize: currentItem?.fontSize ?? textSize,
    })
  }

  const handleSaveTextNote = () => {
    if (!noteModal) return
    const { pageNumber, textId, text, x, y, color, fontSize } = noteModal
    if (!text.trim()) {
      if (textId) handleDeleteText(pageNumber, textId)
      setNoteModal(null)
      return
    }

    const pageData = getPageAnnotations(pageNumber)
    const updatedTexts: TextAnnotation[] = textId
      ? pageData.texts.map((t) =>
          t.id === textId ? { ...t, text: text.trim(), color, fontSize } : t
        )
      : [...pageData.texts, { id: crypto.randomUUID(), x, y, text: text.trim(), color, fontSize }]

    const nextAnnotations = annotations.some((p) => p.pageNumber === pageNumber)
      ? annotations.map((p) => (p.pageNumber === pageNumber ? { ...p, texts: updatedTexts } : p))
      : [...annotations, { pageNumber, strokes: [], texts: updatedTexts }]

    updateAnnotationsState(nextAnnotations)
    setNoteModal(null)
  }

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

  const handleDownload = async () => {
    if (!pdfDoc) return
    setIsDownloading(true)
    try {
      await exportAnnotatedPdf({ signedUrl, annotations, title: doc.title })
    } catch (err: unknown) {
      console.error('Error exporting annotated PDF:', err)
      alert(err instanceof Error ? err.message : 'Failed to export annotated PDF')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleToggleMute = () => {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    soundManager.setMuted(nextMuted)
    if (!nextMuted) {
      if (volume === 0) {
        setVolume(50)
        soundManager.setVolume(50)
        soundManager.playVolumePreview(50)
      } else {
        soundManager.playVolumePreview(volume)
      }
    }
  }

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume)
    soundManager.setVolume(newVolume)
    if (newVolume > 0 && isMuted) {
      setIsMuted(false)
      soundManager.setMuted(false)
    } else if (newVolume === 0 && !isMuted) {
      setIsMuted(true)
      soundManager.setMuted(true)
    }
    soundManager.playVolumePreview(newVolume)
  }

  const toolbarProps: AnnotatorToolbarProps = {
    currentTool,
    onToolChange: setCurrentTool,
    highlighterColor,
    onHighlighterColorChange: setHighlighterColor,
    highlighterMode,
    onHighlighterModeChange: setHighlighterMode,
    penColor,
    onPenColorChange: setPenColor,
    penWidth,
    onPenWidthChange: setPenWidth,
    textSize,
    onTextSizeChange: setTextSize,
    textColor,
    onTextColorChange: setTextColor,
    currentPage,
    numPages,
    onPageChange: handlePageChange,
    viewMode,
    onViewModeChange: setViewMode,
    zoom,
    onZoomChange: setZoom,
    onZoomFitWidth: handleZoomFitWidth,
    canUndo,
    canRedo,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onClearPage: handleClearPage,
    isMuted,
    onToggleMute: handleToggleMute,
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-7.5rem)] w-full max-w-full min-w-0 gap-2 overflow-hidden">
      <AnnotatorHeader
        docTitle={doc.title}
        title={title}
        setTitle={setTitle}
        isEditingTitle={isEditingTitle}
        setIsEditingTitle={setIsEditingTitle}
        onRename={handleRename}
        onBack={() => (isDirty ? setUnsavedLeaveOpen(true) : router.push('/highlight'))}
        isDirty={isDirty}
        isSaving={isSaving}
        saveSuccess={saveSuccess}
        onSave={handleSave}
        isDownloading={isDownloading}
        pdfLoading={pdfLoading}
        onDownload={handleDownload}
        onOpenDeleteConfirm={() => setDeleteConfirmOpen(true)}
        onZoomFitWidth={handleZoomFitWidth}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode(viewMode === 'continuous' ? 'single' : 'continuous')}
        onClearPage={handleClearPage}
        isMuted={isMuted}
        volume={volume}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
      />

      {/* Desktop Toolbar - docked at top for xl+ screens */}
      <div className="z-20 w-full max-w-full min-w-0 shrink-0 hidden xl:block">
        <AnnotatorToolbar variant="desktop" {...toolbarProps} />
      </div>

      <PdfViewport
        containerRef={containerRef}
        pagesWrapperRef={pagesWrapperRef}
        pdfLoading={pdfLoading}
        pdfError={pdfError}
        pdfDoc={pdfDoc}
        numPages={numPages}
        currentPage={currentPage}
        zoom={zoom}
        viewMode={viewMode}
        currentTool={currentTool}
        highlighterColor={highlighterColor}
        highlighterMode={highlighterMode}
        getPageAnnotations={getPageAnnotations}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onCanvasClick={handleCanvasClick}
        onEditText={handleEditText}
        onDeleteText={handleDeleteText}
        onTextLayerPointerDown={handleTextLayerPointerDown}
        onPageVisible={handlePageVisible}
      />

      {/* Mobile Toolbar - docked at bottom for screens < xl */}
      <div className="z-20 w-full max-w-full min-w-0 shrink-0 block xl:hidden">
        <AnnotatorToolbar variant="mobile" {...toolbarProps} />
      </div>

      <AnnotatorDialogs
        docTitle={doc.title}
        noteModal={noteModal}
        setNoteModal={setNoteModal}
        onSaveTextNote={handleSaveTextNote}
        onDeleteTextNote={handleDeleteText}
        unsavedLeaveOpen={unsavedLeaveOpen}
        setUnsavedLeaveOpen={setUnsavedLeaveOpen}
        onLeaveWithoutSaving={() => {
          setIsDirty(false)
          setUnsavedLeaveOpen(false)
          router.push('/highlight')
        }}
        onSaveAndLeave={async () => {
          await saveDocumentAnnotations(doc.id, annotations)
          setIsDirty(false)
          setUnsavedLeaveOpen(false)
          router.push('/highlight')
        }}
        deleteConfirmOpen={deleteConfirmOpen}
        setDeleteConfirmOpen={setDeleteConfirmOpen}
        isDeleting={isDeleting}
        onConfirmDelete={handleDelete}
      />
    </div>
  )
}
