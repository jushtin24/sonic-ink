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
import { updateHighlightDocument } from '@/src/app/actions/highlight'
import type {
  HighlightDocument,
  HighlightDocumentListItem,
} from '@/src/types/highlight'
import { TagSelectorInput } from './tag-selector-input'
import { Loader2 } from 'lucide-react'

interface EditDocumentDialogProps {
  document: HighlightDocument | HighlightDocumentListItem | null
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
  document: HighlightDocument | HighlightDocumentListItem
  onClose: () => void
  onSuccess?: (updated: HighlightDocument) => void
  availableTags: string[]
}) {
  const [title, setTitle] = useState(document.title)
  const [tags, setTags] = useState<string[]>(document.tags || [])
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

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

        <TagSelectorInput
          id="edit-tags"
          label="Tags"
          placeholder="Add a tag..."
          tags={tags}
          onTagsChange={setTags}
          availableTags={availableTags}
          disabled={isPending}
        />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={isPending}>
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
            key={`${document.id}-${document.updated_at}`}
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
