'use client'

import * as React from 'react'
import { useState, useEffect, useCallback, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  HighlightDocument,
  TextAnnotation,
  TextNoteStyle,
  ToolType,
  HighlighterColor,
  HighlighterMode,
} from '@/src/types/highlight'
import {
  saveDocumentAnnotations,
  updateHighlightDocument,
  deleteHighlightDocument,
} from '@/src/app/actions/highlight'
import { toast } from '@/src/components/ui/toast'
import { soundManager } from './sound-manager'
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
  const [penWidth, setPenWidth] = useState<number>(4)
  const [textSize, setTextSize] = useState<number>(18)
  const [textColor, setTextColor] = useState<string>('#000000')
  const [textStyle, setTextStyle] = useState<TextNoteStyle>('pill')
  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.getMuted())
  const [volume, setVolume] = useState<number>(() => soundManager.getVolume())

  useEffect(() => {
    soundManager.preloadSounds().catch(() => {})

    const handleUserInteraction = () => {
      soundManager.unlockAudio()
    }

    window.addEventListener('pointerdown', handleUserInteraction, { capture: true, passive: true })
    window.addEventListener('keydown', handleUserInteraction, { capture: true, passive: true })

    return () => {
      window.removeEventListener('pointerdown', handleUserInteraction, { capture: true })
      window.removeEventListener('keydown', handleUserInteraction, { capture: true })
    }
  }, [])

  // Modals & Transitions
  const [noteModal, setNoteModal] = useState<TextNoteModalState | null>(null)
  const [isSaving, startSaveTransition] = useTransition()
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()
  const [unsavedLeaveOpen, setUnsavedLeaveOpen] = useState(false)
  const saveSuccessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noteModalRef = useRef<TextNoteModalState | null>(null)

  useEffect(() => {
    noteModalRef.current = noteModal
  }, [noteModal])

  useEffect(() => {
    return () => {
      if (saveSuccessTimerRef.current) clearTimeout(saveSuccessTimerRef.current)
    }
  }, [])

  const {
    pdfDoc, numPages, currentPage, pdfLoading, pdfError, zoom, setZoom,
    viewMode, setViewMode, containerRef, pagesWrapperRef,
    handleZoomFitWidth, handlePageVisible, handlePageChange,
  } = usePdfDocument(signedUrl)

  const {
    annotations, isDirty, setIsDirty, canUndo, canRedo,
    getPageAnnotations, updateAnnotationsState, handleUndo, handleRedo,
    handleClearPage, handleDeleteText, handleMoveText, handleTextLayerPointerDown,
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

  const handleSaveTextNote = useCallback(() => {
    if (!noteModal) return
    const { pageNumber, textId, text, x, y, color, fontSize, style } = noteModal
    if (!text.trim()) {
      if (textId) handleDeleteText(pageNumber, textId)
      setNoteModal(null)
      return
    }

    const pageData = getPageAnnotations(pageNumber)
    const updatedTexts: TextAnnotation[] = textId
      ? pageData.texts.map((t) =>
          t.id === textId
            ? { ...t, x, y, text: text.trim(), color, fontSize, style }
            : t
        )
      : [
          ...pageData.texts,
          { id: crypto.randomUUID(), x, y, text: text.trim(), color, fontSize, style },
        ]

    const nextAnnotations = annotations.some((p) => p.pageNumber === pageNumber)
      ? annotations.map((p) => (p.pageNumber === pageNumber ? { ...p, texts: updatedTexts } : p))
      : [...annotations, { pageNumber, strokes: [], texts: updatedTexts }]

    updateAnnotationsState(nextAnnotations)
    setNoteModal(null)
  }, [noteModal, handleDeleteText, getPageAnnotations, annotations, updateAnnotationsState])

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>, pageNumber: number) => {
      const currentModal = noteModalRef.current
      if (currentModal) {
        if (currentModal.text.trim()) {
          handleSaveTextNote()
        } else {
          setNoteModal(null)
        }
        return
      }
      if (currentTool !== 'text') return
      const rect = e.currentTarget.getBoundingClientRect()
      setNoteModal({
        pageNumber,
        textId: null,
        text: '',
        x: Math.round(((e.clientX - rect.left) / zoom) * 10) / 10,
        y: Math.round(((e.clientY - rect.top) / zoom) * 10) / 10,
        color: textColor,
        fontSize: textSize,
        style: textStyle,
      })
    },
    [currentTool, zoom, textColor, textSize, textStyle, handleSaveTextNote]
  )

  const handleEditText = useCallback(
    (pageNumber: number, textId: string, currentVal: string, currentItem?: TextAnnotation) => {
      const currentModal = noteModalRef.current
      if (currentModal && currentModal.textId !== textId && currentModal.text.trim()) {
        handleSaveTextNote()
      }
      setNoteModal({
        pageNumber,
        textId,
        text: currentVal,
        x: currentItem?.x ?? 0,
        y: currentItem?.y ?? 0,
        color: currentItem?.color ?? textColor,
        fontSize: currentItem?.fontSize ?? textSize,
        style: currentItem?.style ?? textStyle,
      })
    },
    [textColor, textSize, textStyle, handleSaveTextNote]
  )

  const handleTextSizeChange = useCallback((size: number) => {
    setTextSize(size)
    setNoteModal((prev) => (prev ? { ...prev, fontSize: size } : null))
  }, [])

  const handleTextColorChange = useCallback((color: string) => {
    setTextColor(color)
    setNoteModal((prev) => (prev ? { ...prev, color } : null))
  }, [])

  const handleTextStyleChange = useCallback((style: TextNoteStyle) => {
    setTextStyle(style)
    setNoteModal((prev) => (prev ? { ...prev, style } : null))
  }, [])

  const handleSave = useCallback(() => {
    startSaveTransition(async () => {
      const res = await saveDocumentAnnotations(doc.id, annotations)
      if (res.success) {
        setIsDirty(false)
        setSaveSuccess(true)
        if (saveSuccessTimerRef.current) clearTimeout(saveSuccessTimerRef.current)
        saveSuccessTimerRef.current = setTimeout(() => setSaveSuccess(false), 2500)
      } else {
        toast.add({
          title: 'Save Failed',
          description: res.error || 'Could not save document annotations.',
          type: 'error',
        })
      }
    })
  }, [doc.id, annotations, setIsDirty])

  const handleToolChange = useCallback(
    (tool: ToolType) => {
      setCurrentTool(tool)
      soundManager.unlockAudio()
      if (tool === 'highlighter') {
        soundManager.playOneShot('highlighter', highlighterColor)
      } else if (tool === 'pen') {
        soundManager.playOneShot('pen')
      }
    },
    [highlighterColor]
  )

  const handleHighlighterColorChange = useCallback((color: HighlighterColor) => {
    setHighlighterColor(color)
    soundManager.unlockAudio()
    soundManager.playOneShot('highlighter', color)
  }, [])

  const handlePenColorChange = useCallback((color: string) => {
    setPenColor(color)
    soundManager.unlockAudio()
    soundManager.playOneShot('pen')
  }, [])

  // Global Keyboard Shortcuts for Snappy Workflow
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      if (isInput) return

      const isMac =
        typeof navigator !== 'undefined' &&
        /Mac|iPod|iPhone|iPad/.test(navigator.platform)
      const modifier = isMac ? e.metaKey : e.ctrlKey

      // Undo (Cmd/Ctrl+Z) or Redo (Cmd/Ctrl+Shift+Z)
      if (modifier && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) {
          if (canRedo) handleRedo()
        } else {
          if (canUndo) handleUndo()
        }
        return
      }

      // Redo (Ctrl+Y on Windows)
      if (modifier && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        if (canRedo) handleRedo()
        return
      }

      // Save (Cmd+S / Ctrl+S)
      if (modifier && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (isDirty && !isSaving) {
          handleSave()
        }
        return
      }

      // Quick Tool Switching (Hotkeys: V, H, P, T, E or 1-5)
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        switch (e.key.toLowerCase()) {
          case 'v':
          case '1':
            handleToolChange('select')
            break
          case 'h':
          case '2':
            handleToolChange('highlighter')
            break
          case 'p':
          case '3':
            handleToolChange('pen')
            break
          case 't':
          case '4':
            handleToolChange('text')
            break
          case 'e':
          case '5':
            handleToolChange('eraser')
            break
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canUndo, canRedo, handleUndo, handleRedo, isDirty, isSaving, handleSave, handleToolChange])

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
        toast.add({
          title: 'Delete Failed',
          description: res.error || 'Could not delete document.',
          type: 'error',
        })
      }
    })
  }

  const handleDownload = async () => {
    if (!pdfDoc) return
    setIsDownloading(true)
    try {
      const { exportAnnotatedPdf } = await import('./pdf-export')
      await exportAnnotatedPdf({ signedUrl, annotations, title: doc.title })
    } catch (err: unknown) {
      console.error('Error exporting annotated PDF:', err)
      toast.add({
        title: 'Export Failed',
        description: err instanceof Error ? err.message : 'Failed to export annotated PDF',
        type: 'error',
      })
    } finally {
      setIsDownloading(false)
    }
  }

  const handleToggleMute = () => {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    soundManager.setMuted(nextMuted)
    if (!nextMuted) {
      const previewTool = currentTool === 'pen' ? 'pen' : 'highlighter'
      if (volume === 0) {
        setVolume(50)
        soundManager.setVolume(50)
        soundManager.playVolumePreview(50, previewTool, highlighterColor)
      } else {
        soundManager.playVolumePreview(volume, previewTool, highlighterColor)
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
    const previewTool = currentTool === 'pen' ? 'pen' : 'highlighter'
    soundManager.playVolumePreview(newVolume, previewTool, highlighterColor)
  }

  const toolbarProps: AnnotatorToolbarProps = {
    currentTool,
    onToolChange: handleToolChange,
    highlighterColor,
    onHighlighterColorChange: handleHighlighterColorChange,
    highlighterMode,
    onHighlighterModeChange: setHighlighterMode,
    penColor,
    onPenColorChange: handlePenColorChange,
    penWidth,
    onPenWidthChange: setPenWidth,
    textSize,
    onTextSizeChange: handleTextSizeChange,
    textColor,
    onTextColorChange: handleTextColorChange,
    textStyle,
    onTextStyleChange: handleTextStyleChange,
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
        activeNoteEditor={noteModal}
        onChangeNoteEditor={setNoteModal}
        onSaveTextNote={handleSaveTextNote}
        getPageAnnotations={getPageAnnotations}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onCanvasClick={handleCanvasClick}
        onEditText={handleEditText}
        onDeleteText={handleDeleteText}
        onMoveText={handleMoveText}
        onTextLayerPointerDown={handleTextLayerPointerDown}
        onPageVisible={handlePageVisible}
      />

      {/* Mobile Toolbar - docked at bottom for screens < xl */}
      <div className="z-20 w-full max-w-full min-w-0 shrink-0 block xl:hidden">
        <AnnotatorToolbar variant="mobile" {...toolbarProps} />
      </div>

      <AnnotatorDialogs
        docTitle={doc.title}
        unsavedLeaveOpen={unsavedLeaveOpen}
        setUnsavedLeaveOpen={setUnsavedLeaveOpen}
        onLeaveWithoutSaving={() => {
          setIsDirty(false)
          setUnsavedLeaveOpen(false)
          router.push('/highlight')
        }}
        onSaveAndLeave={async () => {
          if (isSaving) return
          const res = await saveDocumentAnnotations(doc.id, annotations)
          if (res.success) {
            setIsDirty(false)
            setUnsavedLeaveOpen(false)
            router.push('/highlight')
          } else {
            toast.add({
              title: 'Save Failed',
              description: res.error || 'Could not save annotations before leaving.',
              type: 'error',
            })
          }
        }}
        deleteConfirmOpen={deleteConfirmOpen}
        setDeleteConfirmOpen={setDeleteConfirmOpen}
        isDeleting={isDeleting}
        onConfirmDelete={handleDelete}
      />
    </div>
  )
}
