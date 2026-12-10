'use client'

import * as React from 'react'
import { useState, useRef, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import { Button } from '@/src/components/ui/button'
import { Badge } from '@/src/components/ui/badge'
import { toast } from '@/src/components/ui/toast'
import { extractHtmlFromPdfTextContent } from '@/src/lib/pdf-text-extractor'
import { ScanPageItem, PageRotation, ScanPagePayload } from '@/src/types/notes'
import {
  Sparkles,
  UploadCloud,
  RotateCcw,
  RotateCw,
  Loader2,
  Check,
  CheckCircle2,
  Plus,
  FileImage,
  FileText,
  CheckSquare,
  Square,
  Timer,
  X,
} from 'lucide-react'
import { cn } from 'cn'

interface AiScanDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInsertExtractedHtml: (html: string) => void
}

async function rotateImageDataUrl(
  dataUrl: string,
  rotation: PageRotation
): Promise<string> {
  if (rotation === 0) return dataUrl

  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.onload = () => {
      const canvas = window.document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(dataUrl)
        return
      }

      if (rotation === 90 || rotation === 270) {
        canvas.width = img.height
        canvas.height = img.width
      } else {
        canvas.width = img.width
        canvas.height = img.height
      }

      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)

      resolve(canvas.toDataURL('image/jpeg', 0.9))
    }
    img.onerror = (err) => reject(err)
    img.src = dataUrl
  })
}

export function AiScanDialog({
  open,
  onOpenChange,
  onInsertExtractedHtml,
}: AiScanDialogProps) {
  const [pages, setPages] = useState<ScanPageItem[]>([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scanElapsedMs, setScanElapsedMs] = useState(0)
  const [scanProgress, setScanProgress] = useState<string | null>(null)
  const [scanningCount, setScanningCount] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!isScanning) return

    const startTime = performance.now()

    const interval = window.setInterval(() => {
      setScanElapsedMs(performance.now() - startTime)
    }, 100)

    return () => window.clearInterval(interval)
  }, [isScanning])

  const formatElapsedTime = (ms: number) => {
    const totalSeconds = ms / 1000
    if (totalSeconds < 60) {
      return `${totalSeconds.toFixed(1)}s`
    }
    const mins = Math.floor(totalSeconds / 60)
    const secs = (totalSeconds % 60).toFixed(1)
    return `${mins}m ${secs}s`
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList)
    if (filesArray.length === 0) return

    setError(null)
    setIsLoadingFiles(true)

    try {
      const newPageItems: ScanPageItem[] = []

      for (const file of filesArray) {
        const isPdf =
          file.type === 'application/pdf' ||
          file.name.toLowerCase().endsWith('.pdf')
        const isImage =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)

        if (!isPdf && !isImage) {
          setError(
            `Unsupported file "${file.name}". Please upload PDF or image files (PNG, JPG, WebP).`
          )
          continue
        }

        if (isPdf) {
          const pdfjsLib = await import('pdfjs-dist')
          if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
          }

          const arrayBuffer = await file.arrayBuffer()
          const loadingTask = pdfjsLib.getDocument({
            data: new Uint8Array(arrayBuffer),
            cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.4.299'}/cmaps/`,
            cMapPacked: true,
          })
          const pdfDoc = await loadingTask.promise

          try {
            for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
              const page = await pdfDoc.getPage(pageNum)
              const viewport = page.getViewport({ scale: 1.4 })
              const canvas = window.document.createElement('canvas')
              const ctx = canvas.getContext('2d')
              if (!ctx) continue

              canvas.width = viewport.width
              canvas.height = viewport.height

              const [, textContent] = await Promise.all([
                page.render({
                  canvasContext: ctx,
                  viewport,
                  canvas,
                }).promise,
                page.getTextContent(),
              ])

              const { hasSelectableText, html: extractedHtml } =
                extractHtmlFromPdfTextContent(textContent)

              const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
              canvas.width = 0
              canvas.height = 0
              newPageItems.push({
                id: crypto.randomUUID(),
                sourceFileName: file.name,
                pageNumber: pageNum,
                dataUrl,
                rotation: 0,
                selected: true,
                scanned: false,
                hasSelectableText,
                extractedHtml: hasSelectableText ? extractedHtml : undefined,
              })
            }
          } finally {
            loadingTask.destroy().catch(() => {})
          }
        } else if (isImage) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => {
              const img = new window.Image()
              img.onload = () => {
                // Downscale excessively large photos to max 1600px dimension for fast upload
                const maxDim = 1600
                let w = img.width
                let h = img.height
                if (w > maxDim || h > maxDim) {
                  if (w > h) {
                    h = Math.round((h * maxDim) / w)
                    w = maxDim
                  } else {
                    w = Math.round((w * maxDim) / h)
                    h = maxDim
                  }
                }
                const canvas = window.document.createElement('canvas')
                canvas.width = w
                canvas.height = h
                const ctx = canvas.getContext('2d')
                if (ctx) {
                  ctx.drawImage(img, 0, 0, w, h)
                  resolve(canvas.toDataURL('image/jpeg', 0.85))
                } else {
                  resolve(reader.result as string)
                }
              }
              img.onerror = reject
              img.src = reader.result as string
            }
            reader.onerror = reject
            reader.readAsDataURL(file)
          })

          newPageItems.push({
            id: crypto.randomUUID(),
            sourceFileName: file.name,
            pageNumber: 1,
            dataUrl,
            rotation: 0,
            selected: true,
            scanned: false,
          })
        }
      }

      if (newPageItems.length > 0) {
        setPages((prev) => [...prev, ...newPageItems])
      }
    } catch (err: unknown) {
      console.error('Error loading files for AI scan:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load one or more files.'
      )
    } finally {
      setIsLoadingFiles(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRotate = (id: string, delta: -90 | 90) => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        const next = (((p.rotation + delta) % 360) + 360) % 360
        return { ...p, rotation: next as PageRotation }
      })
    )
  }

  const handleToggleSelect = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    )
  }

  const handleSelectAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: true })))
  }

  const handleDeselectAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: false })))
  }

  const handleClearAll = () => {
    setPages([])
    setError(null)
  }

  const handleRemovePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id))
  }

  const handleCancelScan = () => {
    abortControllerRef.current?.abort()
  }

  const selectedPages = pages.filter((p) => p.selected)
  const scannedCount = pages.filter((p) => p.scanned).length
  const allSelected = pages.length > 0 && selectedPages.length === pages.length
  const noneSelected = selectedPages.length === 0

  const handleScanWithAi = async () => {
    if (selectedPages.length === 0) {
      setError('Please select at least one page or image to scan.')
      return
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    setError(null)
    setScanElapsedMs(0)
    setScanProgress(null)
    setScanningCount(selectedPages.length)
    setIsScanning(true)

    const totalSelected = selectedPages.length
    const pageHtmlResults = new Array<string>(totalSelected).fill('')
    const finishedIds = new Set<string>()
    const ocrEntries: Array<{ index: number; item: ScanPageItem }> = []

    try {
      const instantIds = new Set<string>()

      selectedPages.forEach((item, index) => {
        if (item.hasSelectableText && item.extractedHtml) {
          pageHtmlResults[index] = item.extractedHtml
          instantIds.add(item.id)
          finishedIds.add(item.id)
        } else {
          ocrEntries.push({ index, item })
        }
      })

      if (instantIds.size > 0) {
        setPages((prev) =>
          prev.map((p) =>
            instantIds.has(p.id) ? { ...p, scanned: true, selected: false } : p
          )
        )
      }

      if (ocrEntries.length > 0) {
        // Rotate only the pages that require AI OCR in parallel
        const payloadEntries = await Promise.all(
          ocrEntries.map(async ({ index, item }) => {
            const rotatedDataUrl = await rotateImageDataUrl(
              item.dataUrl,
              item.rotation
            )
            const base64Data = rotatedDataUrl.includes(',')
              ? rotatedDataUrl.split(',')[1]
              : rotatedDataUrl

            return {
              id: item.id,
              index,
              payload: {
                sourceFileName: item.sourceFileName,
                pageNumber: item.pageNumber,
                mimeType: 'image/jpeg',
                base64Data,
              } satisfies ScanPagePayload,
            }
          })
        )

        if (controller.signal.aborted) {
          const partialHtml = pageHtmlResults.filter(Boolean).join('\n<hr />\n')
          if (partialHtml) {
            onInsertExtractedHtml(partialHtml)
          }
          toast.add({
            title: 'Scan Cancelled',
            description:
              finishedIds.size > 0
                ? 'AI scanning was cancelled. Completed pages were inserted into your note.'
                : 'AI scanning was cancelled.',
            type: 'info',
          })
          return
        }

        // Split OCR pages into batches of 3 and run up to 2 batches concurrently
        const BATCH_SIZE = 3
        const CONCURRENCY = 2
        const batches: Array<typeof payloadEntries> = []
        for (let i = 0; i < payloadEntries.length; i += BATCH_SIZE) {
          batches.push(payloadEntries.slice(i, i + BATCH_SIZE))
        }

        let completedBatches = 0

        if (batches.length > 1) {
          setScanProgress(`0/${batches.length} OCR batches`)
        }

        for (let start = 0; start < batches.length; start += CONCURRENCY) {
          if (controller.signal.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }

          const windowBatches = batches.slice(start, start + CONCURRENCY)
          await Promise.all(
            windowBatches.map(async (batch) => {
              const response = await fetch('/api/notes/scan', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  pages: batch.map((entry) => entry.payload),
                }),
                signal: controller.signal,
              })

              const rawText = await response.text()
              let result: {
                success?: boolean
                html?: string
                error?: string
              } = {}
              try {
                result = rawText ? JSON.parse(rawText) : {}
              } catch {
                result = {}
              }

              if (!response.ok || !result.success || !result.html) {
                throw new Error(
                  result.error ||
                    (response.status === 413
                      ? 'Scan batch exceeded server payload limits. Try fewer pages.'
                      : `Failed to extract text (HTTP ${response.status}).`)
                )
              }

              // Store the batch HTML at the first page index of the batch to preserve order
              pageHtmlResults[batch[0].index] = result.html

              // Actively mark finished pages in this batch as green (scanned) and deselect them
              const batchIds = new Set(batch.map((entry) => entry.id))
              batchIds.forEach((id) => finishedIds.add(id))
              setPages((prev) =>
                prev.map((p) =>
                  batchIds.has(p.id)
                    ? { ...p, scanned: true, selected: false }
                    : p
                )
              )

              completedBatches += 1
              if (batches.length > 1) {
                setScanProgress(
                  `${completedBatches}/${batches.length} OCR batches`
                )
              }
            })
          )
        }
      }

      const combinedHtml = pageHtmlResults.filter(Boolean).join('\n<hr />\n')
      if (!combinedHtml) {
        setError('No readable text was extracted from the selected pages.')
        return
      }

      // Insert extracted text into the note editor
      onInsertExtractedHtml(combinedHtml)

      const instantCount = totalSelected - ocrEntries.length
      toast.add({
        title:
          ocrEntries.length === 0
            ? 'Instant PDF Extract Complete'
            : 'AI Scan Complete',
        description:
          ocrEntries.length === 0
            ? `Extracted selectable text from ${totalSelected} ${
                totalSelected === 1 ? 'page' : 'pages'
              } directly into your note.`
            : instantCount > 0
            ? `Extracted ${instantCount} text ${
                instantCount === 1 ? 'page' : 'pages'
              } + ${ocrEntries.length} OCR ${
                ocrEntries.length === 1 ? 'page' : 'pages'
              } into your note.`
            : `Scanned ${totalSelected} ${
                totalSelected === 1 ? 'page' : 'pages'
              } and inserted into your note.`,
        type: 'success',
      })
    } catch (err: unknown) {
      const partialHtml = pageHtmlResults.filter(Boolean).join('\n<hr />\n')
      if (partialHtml) {
        onInsertExtractedHtml(partialHtml)
      }

      if (
        (err instanceof Error && err.name === 'AbortError') ||
        controller.signal.aborted
      ) {
        toast.add({
          title: 'Scan Cancelled',
          description:
            finishedIds.size > 0
              ? 'AI scanning was cancelled. Completed pages were inserted into your note.'
              : 'AI scanning was cancelled.',
          type: 'info',
        })
        return
      }
      const baseError =
        err instanceof Error
          ? err.message
          : 'An error occurred while scanning with AI.'
      setError(
        finishedIds.size > 0
          ? `${baseError} (Completed pages were still inserted into your note.)`
          : baseError
      )
    } finally {
      abortControllerRef.current = null
      setScanProgress(null)
      setScanningCount(0)
      setIsScanning(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isScanning && !isLoadingFiles) {
          onOpenChange(nextOpen)
        }
      }}
    >
      <DialogContent className="sm:max-w-4xl lg:max-w-5xl max-h-[90vh] flex flex-col min-h-0 overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-primary" />
            <span>AI Scan PDF & Images into Note</span>
          </DialogTitle>
          <DialogDescription>
            Upload multiple PDFs or images, rotate any sideways/upside-down pages so they are upright, and let Gemini AI transcribe them directly into your note.
          </DialogDescription>
        </DialogHeader>

        {/* Hidden Multi-File Input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              processFiles(e.target.files)
            }
          }}
        />

        <div className="flex-1 min-h-0 overflow-y-auto space-y-4 px-1 py-2">
          {error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Dropzone when empty */}
          {pages.length === 0 && !isLoadingFiles ? (
            <div
              role="button"
              tabIndex={0}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  processFiles(e.dataTransfer.files)
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-all',
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
              )}
            >
              <div className="mb-3 flex items-center gap-2 rounded-full bg-primary/10 p-3.5 text-primary">
                <UploadCloud className="size-7" />
              </div>
              <p className="text-sm font-semibold">
                Click to upload or drag & drop files here
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports multiple PDFs and Images (PNG, JPG, WebP)
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Top Action Bar for Loaded Pages */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="secondary">
                    {selectedPages.length} of {pages.length} selected
                  </Badge>
                  {scannedCount > 0 && (
                    <Badge
                      variant="outline"
                      className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
                      <span>{scannedCount} scanned</span>
                    </Badge>
                  )}

                  <div className="flex items-center gap-1 pl-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleSelectAll}
                      disabled={allSelected || isLoadingFiles || isScanning}
                      className="gap-1 text-[11px]"
                    >
                      <CheckSquare className="size-3" />
                      <span>Select All</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleDeselectAll}
                      disabled={noneSelected || isLoadingFiles || isScanning}
                      className="gap-1 text-[11px]"
                    >
                      <Square className="size-3" />
                      <span>Deselect All</span>
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoadingFiles || isScanning}
                    className="gap-1"
                  >
                    <Plus className="size-3.5" />
                    <span>Add More Files</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleClearAll}
                    disabled={isLoadingFiles || isScanning}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {/* Loading indicator while rendering PDF pages */}
              {isLoadingFiles && (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed py-6 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Rendering pages for preview...</span>
                </div>
              )}

              {/* Grid of Page / Image Previews with Rotation Controls */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 p-0.5">
                {pages.map((item, idx) => {
                  const isPdfFile = item.sourceFileName
                    .toLowerCase()
                    .endsWith('.pdf')

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={isScanning ? -1 : 0}
                      aria-pressed={item.selected}
                      onClick={() => !isScanning && handleToggleSelect(item.id)}
                      onKeyDown={(e) => {
                        if (
                          !isScanning &&
                          (e.key === 'Enter' || e.key === ' ')
                        ) {
                          e.preventDefault()
                          handleToggleSelect(item.id)
                        }
                      }}
                      className={cn(
                        'group relative flex flex-col justify-between rounded-xl border-2 bg-card p-3 shadow-xs transition-all select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                        !isScanning && 'cursor-pointer',
                        item.scanned && !item.selected
                          ? 'border-emerald-500 bg-emerald-500/[0.04]'
                          : item.scanned && item.selected
                          ? 'border-emerald-500 bg-emerald-500/[0.08]'
                          : item.selected
                          ? 'border-primary bg-primary/[0.02]'
                          : 'border-border opacity-60 hover:opacity-90'
                      )}
                    >
                      {/* Card Header: Checkbox + Filename + Scanned / Page Badge + Remove */}
                      <div className="flex items-center justify-between gap-1.5 pb-2">
                        <div className="flex min-w-0 items-center gap-1.5 text-left">
                          <div
                            className={cn(
                              'flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
                              item.selected
                                ? item.scanned
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-primary bg-primary text-primary-foreground'
                                : 'border-muted-foreground/40 bg-background'
                            )}
                          >
                            {item.selected && <Check className="size-3" />}
                          </div>
                          <span
                            className="truncate text-xs font-medium"
                            title={item.sourceFileName}
                          >
                            {item.sourceFileName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {item.scanned && (
                            <Badge
                              variant="outline"
                              className="px-1.5 py-0 text-[10px] gap-0.5 border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold"
                            >
                              <CheckCircle2 className="size-2.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Scanned</span>
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className="px-1.5 py-0 text-[10px] gap-0.5"
                          >
                            {isPdfFile ? (
                              <FileText className="size-2.5 text-primary" />
                            ) : (
                              <FileImage className="size-2.5 text-primary" />
                            )}
                            <span>
                              {isPdfFile ? `P.${item.pageNumber}` : `#${idx + 1}`}
                            </span>
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={isScanning}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRemovePage(item.id)
                            }}
                            className="size-5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            title="Remove page"
                            aria-label={`Remove ${item.sourceFileName} page ${item.pageNumber}`}
                          >
                            <X className="size-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Visual Preview Container with Live CSS Rotation */}
                      <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-lg border bg-muted/40 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.dataUrl}
                          alt={`${item.sourceFileName} page ${item.pageNumber}`}
                          className="max-h-full max-w-full object-contain transition-transform duration-200 shadow-xs rounded-xs"
                          style={{
                            transform: `rotate(${item.rotation}deg)${
                              item.rotation === 90 || item.rotation === 270
                                ? ' scale(0.78)'
                                : ''
                            }`,
                          }}
                        />

                        {item.scanned ? (
                          <div className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                            <CheckCircle2 className="size-3" />
                            <span>Already Scanned</span>
                          </div>
                        ) : item.hasSelectableText ? (
                          <div className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1 rounded-md border border-primary/30 bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-primary shadow-xs">
                            <FileText className="size-3" />
                            <span>Instant Text</span>
                          </div>
                        ) : null}

                        {item.rotation !== 0 && (
                          <span className="absolute bottom-1.5 right-1.5 rounded bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold text-foreground shadow-xs border">
                            {item.rotation}°
                          </span>
                        )}
                      </div>

                      {/* Rotation Controls Footer */}
                      <div className="mt-2 flex items-center justify-between gap-1 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRotate(item.id, -90)
                          }}
                          disabled={isScanning}
                          className="flex-1 gap-1 text-[11px]"
                          title="Rotate 90° Counter-Clockwise"
                        >
                          <RotateCcw className="size-3" />
                          <span>Left 90°</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRotate(item.id, 90)
                          }}
                          disabled={isScanning}
                          className="flex-1 gap-1 text-[11px]"
                          title="Rotate 90° Clockwise"
                        >
                          <RotateCw className="size-3" />
                          <span>Right 90°</span>
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3 sm:justify-between sm:items-center">
          {/* Bottom-left Timer Indicator */}
          <div className="flex items-center">
            {isScanning && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Timer className="size-3.5 animate-pulse" />
                <span>Scanning time:</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatElapsedTime(scanElapsedMs)}
                </span>
                {scanProgress && (
                  <span className="text-primary/80">· {scanProgress}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {isScanning ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelScan}
                className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-4" />
                <span>Cancel Scan</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoadingFiles}
              >
                Close
              </Button>
            )}
            <Button
              type="button"
              onClick={handleScanWithAi}
              disabled={
                selectedPages.length === 0 || isScanning || isLoadingFiles
              }
              className="gap-1.5"
            >
              {isScanning ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>
                    Scanning {scanningCount}{' '}
                    {scanningCount === 1 ? 'page' : 'pages'} with AI...
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  <span>
                    Extract Text with AI (
                    {selectedPages.length})
                  </span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
