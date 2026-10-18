'use client'

import * as React from 'react'
import { useState, useRef, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
import { Badge } from '@/src/components/ui/badge'
import { createClient } from '@/src/lib/supabase/client'
import {
  uploadHighlightDocument,
  createHighlightDocumentRecord,
} from '@/src/app/actions/highlight'
import { UploadCloud, FileText, X, Loader2, Tag as TagIcon, Plus } from 'lucide-react'

interface UploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  availableTags?: string[]
}

export function UploadDialog({
  open,
  onOpenChange,
  onSuccess,
  availableTags = [],
}: UploadDialogProps) {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith('.pdf') && selectedFile.type !== 'application/pdf') {
      setError('Please select a valid PDF file.')
      return
    }
    if (selectedFile.size > 40 * 1024 * 1024) {
      setError('File size must be 40MB or less.')
      return
    }
    setError(null)
    setFile(selectedFile)
    if (!title) {
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''))
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove))
  }

  const handleAddExistingTag = (tag: string) => {
    const trimmed = tag.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
      setTagInput('')
    }
  }

  const unselectedExistingTags = availableTags.filter((t) => {
    const lower = t.toLowerCase()
    const notSelected = !tags.some((selected) => selected.toLowerCase() === lower)
    const matchesInput = !tagInput.trim() || lower.includes(tagInput.trim().toLowerCase())
    return notSelected && matchesInput
  })

  const resetForm = () => {
    setFile(null)
    setTitle('')
    setTagInput('')
    setTags([])
    setError(null)
  }

  const handleUpload = () => {
    if (!file) {
      setError('Please choose a PDF file to upload.')
      return
    }

    if (file.size > 40 * 1024 * 1024) {
      setError('File size must be 40MB or less.')
      return
    }

    setError(null)
    startTransition(async () => {
      try {
        const docId = crypto.randomUUID()
        const docTitle = title.trim() || file.name.replace(/\.[^/.]+$/, '')

        // Client-side direct upload to Supabase Storage:
        // Bypasses Vercel's 4.5MB Serverless Function payload limit,
        // allowing fast, direct uploads up to 40MB directly to cloud storage.
        const supabase = createClient()
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          setError('You must be signed in to upload documents.')
          return
        }

        const filePath = `${user.id}/${docId}.pdf`

        const { error: storageError } = await supabase.storage
          .from('highlight_documents')
          .upload(filePath, file, {
            contentType: 'application/pdf',
            upsert: false,
          })

        if (storageError) {
          // If direct storage upload failed and file is small enough (<= 4.5MB), fallback to Server Action
          if (file.size <= 4.5 * 1024 * 1024) {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('title', docTitle)
            formData.append('tags', JSON.stringify(tags))

            const res = await uploadHighlightDocument(formData)
            if (res.success && res.document) {
              resetForm()
              onOpenChange(false)
              if (onSuccess) onSuccess()
              router.push(`/highlight/${res.document.id}`)
              return
            }
          }
          setError(`Upload failed: ${storageError.message}`)
          return
        }

        // Record document metadata in database via server action
        const res = await createHighlightDocumentRecord({
          id: docId,
          title: docTitle,
          filePath,
          fileSize: file.size,
          tags,
        })

        if (res.success && res.document) {
          resetForm()
          onOpenChange(false)
          if (onSuccess) onSuccess()
          router.push(`/highlight/${res.document.id}`)
        } else {
          setError(res.error || 'Failed to create document record')
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'An error occurred during upload')
      }
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isPending) {
          if (!nextOpen) resetForm()
          onOpenChange(nextOpen)
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload PDF Document</DialogTitle>
          <DialogDescription>
            Upload a PDF document to highlight, annotate, and take sound-reactive notes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Drag and Drop Zone */}
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileSelect(e.target.files[0])
                  }
                }}
              />
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <UploadCloud className="size-6 text-primary" />
              </div>
              <p className="text-sm font-medium">Click to upload or drag & drop</p>
              <p className="mt-1 text-xs text-muted-foreground">PDF files up to 40MB</p>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3">
              <div className="flex items-center space-x-3 truncate">
                <div className="rounded-md bg-primary/10 p-2 text-primary">
                  <FileText className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setFile(null)}
                disabled={isPending}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {/* Title Input */}
          <div className="space-y-1.5">
            <Label htmlFor="doc-title">Document Title</Label>
            <Input
              id="doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Biology Chapter 4 Notes"
              disabled={isPending}
            />
          </div>

          {/* Tags Input */}
          <div className="space-y-1.5">
            <Label htmlFor="tags">Tags (optional)</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <TagIcon className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="tags"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddTag()
                    }
                  }}
                  className="pl-8"
                  placeholder="e.g. school, work, exam"
                  disabled={isPending}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleAddTag}
                disabled={!tagInput.trim() || isPending}
              >
                Add
              </Button>
            </div>

            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1 pr-1 text-xs">
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="rounded-full hover:bg-destructive/10 hover:text-destructive p-0.5 transition-colors"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {/* Existing tags options */}
            {unselectedExistingTags.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Existing tags (click to add):
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {unselectedExistingTags.map((existingTag) => (
                    <button
                      key={existingTag}
                      type="button"
                      onClick={() => handleAddExistingTag(existingTag)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-dashed border-border bg-muted/30 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                    >
                      <Plus className="size-3" />
                      <span>#{existingTag}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!file || isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Uploading...
              </>
            ) : (
              'Upload Document'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

