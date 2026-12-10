import { useState, useEffect, useCallback } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { usePinchZoom } from './use-pinch-zoom'

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
}

export function usePdfDocument(signedUrl: string) {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState<number>(0)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [pdfLoading, setPdfLoading] = useState<boolean>(true)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number>(1.2)
  const [viewMode, setViewMode] = useState<'single' | 'continuous'>('continuous')

  const [loadedUrl, setLoadedUrl] = useState(signedUrl)
  if (loadedUrl !== signedUrl) {
    setLoadedUrl(signedUrl)
    setPdfLoading(true)
    setPdfError(null)
  }

  useEffect(() => {
    let cancelled = false
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null

    const load = async () => {
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
        }
        loadingTask = pdfjsLib.getDocument({
          url: signedUrl,
          cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.4.299'}/cmaps/`,
          cMapPacked: true,
        })
        const loadedPdf = await loadingTask.promise
        if (cancelled) {
          loadingTask.destroy().catch(() => {})
          return
        }
        setPdfDoc(loadedPdf)
        setNumPages(loadedPdf.numPages)
        setPdfLoading(false)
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
      if (loadingTask) {
        loadingTask.destroy().catch(() => {})
      }
    }
  }, [signedUrl])

  const { containerRef, pagesWrapperRef, handleZoomFitWidth } = usePinchZoom({
    zoom,
    setZoom,
    pdfDoc,
    currentPage,
  })

  const handlePageVisible = useCallback((pageNumber: number) => {
    setCurrentPage(pageNumber)
  }, [])

  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage < 1 || newPage > numPages) return
      setCurrentPage(newPage)
      if (viewMode === 'continuous') {
        window.document
          .getElementById(`pdf-page-${newPage}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    },
    [numPages, viewMode]
  )

  return {
    pdfDoc,
    numPages,
    currentPage,
    pdfLoading,
    pdfError,
    zoom,
    setZoom,
    viewMode,
    setViewMode,
    containerRef,
    pagesWrapperRef,
    handleZoomFitWidth,
    handlePageVisible,
    handlePageChange,
  }
}

