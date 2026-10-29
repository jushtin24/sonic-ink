import { useEffect, useRef, useCallback } from 'react'
import * as pdfjsLib from 'pdfjs-dist'

interface UsePinchZoomOptions {
  zoom: number
  setZoom: (zoom: number) => void
  pdfDoc: pdfjsLib.PDFDocumentProxy | null
  currentPage: number
}

export function usePinchZoom({
  zoom,
  setZoom,
  pdfDoc,
  currentPage,
}: UsePinchZoomOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const pagesWrapperRef = useRef<HTMLDivElement | null>(null)

  const isPinchingRef = useRef<boolean>(false)
  const pinchStartDistRef = useRef<number>(0)
  const pinchStartZoomRef = useRef<number>(1.2)

  // Pinch-to-Zoom Gesture Handler on the PDF container
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchingRef.current = true
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        pinchStartDistRef.current = Math.hypot(
          t1.clientX - t2.clientX,
          t1.clientY - t2.clientY
        )
        pinchStartZoomRef.current = zoom
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (isPinchingRef.current && e.touches.length === 2) {
        e.preventDefault() // Block browser default whole-page viewport scaling
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        const currentDist = Math.hypot(
          t1.clientX - t2.clientX,
          t1.clientY - t2.clientY
        )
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
                Math.max(
                  0.5,
                  Math.round(pinchStartZoomRef.current * scaleFactor * 100) / 100
                )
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
  }, [zoom, setZoom])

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
        (parseFloat(style.paddingLeft) || 16) +
        (parseFloat(style.paddingRight) || 16)
      const availableWidth = container.clientWidth - paddingX - 8

      if (availableWidth > 0) {
        const targetZoom = Math.min(
          3.0,
          Math.max(0.5, availableWidth / unscaledWidth)
        )
        setZoom(Math.round(targetZoom * 100) / 100)
      }
    } catch (err) {
      console.error('Error calculating fit to width zoom:', err)
    }
  }, [pdfDoc, currentPage, setZoom])

  return {
    containerRef,
    pagesWrapperRef,
    handleZoomFitWidth,
  }
}

