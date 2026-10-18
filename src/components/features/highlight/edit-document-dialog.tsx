'use client'

import * as React from 'react'
import { useState, useTransition } from 'react'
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
import { updateHighlightDocument } from '@/src/app/actions/highlight'
import { HighlightDocument } from '@/src/types/highlight'
import { Loader2, Tag as TagIcon, X, Plus } from 'lucide-react'

interface EditDocumentDialogProps {
  document: HighlightDocument | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (updated: HighlightDocument) => void
  availableTags?: string[]
}

function EditDocumentForm({
  document,
  onClose,
  onSuccess,
  availableTags,
}: {
  document: HighlightDocument
  onClose: () => void
  onSuccess?: (updated: HighlightDocument) => void
  availableTags: string[]
}) {
  const [title, setTitle] = useState(document.title)
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>(document.tags || [])
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
      setTagInput('')
    }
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

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove))
  }

  const handleSave = () => {
    if (!title.trim()) {
      setError('Document title cannot be empty')
      return
    }

    setError(null)
    startTransition(async () => {
      const res = await updateHighlightDocument(document.id, {
        title: title.trim(),
        tags,
      })

      if (res.success && res.document) {
        onClose()
        if (onSuccess) onSuccess(res.document)
      } else {
        setError(res.error || 'Failed to update document')
      }
    })
  }

  return (
    <>
      <div className="space-y-4 py-2">
        {error && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="edit-title">Document Title</Label>
          <Input
            id="edit-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title"
            disabled={isPending}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-tags">Tags</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <TagIcon className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                className="pl-8"
                placeholder="Add a tag..."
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
          onClick={onClose}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </DialogFooter>
    </>
  )
}

export function EditDocumentDialog({
  document,
  open,
  onOpenChange,
  onSuccess,
  availableTags = [],
}: EditDocumentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Document</DialogTitle>
          <DialogDescription>
            Rename your PDF and manage its associated tags.
          </DialogDescription>
        </DialogHeader>

        {document && (
          <EditDocumentForm
            key={document.id}
            document={document}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
            availableTags={availableTags}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

