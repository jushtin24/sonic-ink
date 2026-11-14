'use client'

import * as React from 'react'
import { useState, useTransition } from 'react'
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
import { createNoteDocument } from '@/src/app/actions/notes'
import { TagSelectorInput } from '@/src/components/features/highlight/tag-selector-input'
import { Loader2, NotebookPen } from 'lucide-react'

interface CreateNoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  availableTags?: string[]
}

export function CreateNoteDialog({
  open,
  onOpenChange,
  onSuccess,
  availableTags = [],
}: CreateNoteDialogProps) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const resetForm = () => {
    setTitle('')
    setTags([])
    setError(null)
  }

  const handleCreate = () => {
    if (!title.trim()) {
      setError('Please enter a title for your note.')
      return
    }

    setError(null)
    startTransition(async () => {
      try {
        const res = await createNoteDocument({
          title: title.trim(),
          tags,
        })

        if (res.success && res.document) {
          resetForm()
          onOpenChange(false)
          if (onSuccess) onSuccess()
          router.push(`/notes/${res.document.id}`)
        } else {
          setError(res.error || 'Failed to create note.')
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'An error occurred creating the note.')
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
          <DialogTitle className="flex items-center gap-2">
            <NotebookPen className="size-5 text-primary" />
            <span>Create New Note</span>
          </DialogTitle>
          <DialogDescription>
            Give your note a title and optional tags. You can edit the rich-text note and scan PDFs/images inside.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Title Input */}
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Note Title</Label>
            <Input
              id="note-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && title.trim()) {
                  e.preventDefault()
                  handleCreate()
                }
              }}
              placeholder="e.g. Organic Chemistry Lecture 3"
              disabled={isPending}
              autoFocus
            />
          </div>

          {/* Tags Input */}
          <TagSelectorInput
            id="note-tags"
            label="Tags (optional)"
            placeholder="e.g. chemistry, midterm, lecture"
            tags={tags}
            onTagsChange={setTags}
            availableTags={availableTags}
            disabled={isPending}
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!title.trim() || isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Note'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
