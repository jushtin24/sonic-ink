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
import { updateNoteDocument } from '@/src/app/actions/notes'
import type { NoteDocument, NoteDocumentListItem } from '@/src/types/notes'
import { TagSelectorInput } from '@/src/components/features/highlight/tag-selector-input'
import { Loader2 } from 'lucide-react'

interface EditNoteDialogProps {
  note: NoteDocument | NoteDocumentListItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (updated: NoteDocument) => void
  availableTags?: string[]
}

function EditNoteForm({
  note,
  onClose,
  onSuccess,
  availableTags,
}: {
  note: NoteDocument | NoteDocumentListItem
  onClose: () => void
  onSuccess?: (updated: NoteDocument) => void
  availableTags: string[]
}) {
  const [title, setTitle] = useState(note.title)
  const [tags, setTags] = useState<string[]>(note.tags || [])
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    if (!title.trim()) {
      setError('Note title cannot be empty')
      return
    }

    setError(null)
    startTransition(async () => {
      const res = await updateNoteDocument(note.id, {
        title: title.trim(),
        tags,
      })

      if (res.success && res.document) {
        onClose()
        if (onSuccess) onSuccess(res.document)
      } else {
        setError(res.error || 'Failed to update note')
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
          <Label htmlFor="edit-note-title">Note Title</Label>
          <Input
            id="edit-note-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title"
            disabled={isPending}
          />
        </div>

        <TagSelectorInput
          id="edit-note-tags"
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

export function EditNoteDialog({
  note,
  open,
  onOpenChange,
  onSuccess,
  availableTags = [],
}: EditNoteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Note</DialogTitle>
          <DialogDescription>
            Rename your note and manage its associated tags.
          </DialogDescription>
        </DialogHeader>

        {note && (
          <EditNoteForm
            key={`${note.id}-${note.updated_at}`}
            note={note}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
            availableTags={availableTags}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
