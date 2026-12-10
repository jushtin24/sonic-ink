'use client'

import * as React from 'react'
import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAction,
} from '@/src/components/ui/card'
import { Button } from '@/src/components/ui/button'
import { Badge } from '@/src/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import type { NoteDocument, NoteDocumentListItem } from '@/src/types/notes'
import { deleteNoteDocument, getNoteDocumentById } from '@/src/app/actions/notes'
import { formatDate } from '@/src/components/features/dashboard/dashboard-utils'
import { toast } from '@/src/components/ui/toast'
import { EditNoteDialog } from './edit-note-dialog'
import {
  NotebookText,
  MoreVertical,
  Pencil,
  Trash2,
  Loader2,
  Calendar,
  AlignLeft,
  FileDown,
} from 'lucide-react'

interface NoteCardProps {
  note: NoteDocumentListItem
  onDeleted?: (id: string) => void
  onUpdated?: (updated: NoteDocument) => void
  onTagClick?: (tag: string) => void
  availableTags?: string[]
}

export function NoteCard({
  note,
  onDeleted,
  onUpdated,
  onTagClick,
  availableTags = [],
}: NoteCardProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()

  const handleExportPdf = async () => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const [res, { exportNotePdfWithToast }] = await Promise.all([
        getNoteDocumentById(note.id),
        import('./note-pdf-export'),
      ])
      if (!res.success || !res.document) {
        toast.add({
          title: 'Export Failed',
          description: res.error || 'Could not load note content for export.',
          type: 'error',
        })
        return
      }
      await exportNotePdfWithToast({
        title: res.document.title,
        tags: res.document.tags,
        content: res.document.content,
        updatedAt: res.document.updated_at || res.document.created_at,
      })
    } finally {
      setIsExporting(false)
    }
  }

  const handleDelete = () => {
    startDeleteTransition(async () => {
      const res = await deleteNoteDocument(note.id)
      if (res.success) {
        setDeleteConfirmOpen(false)
        if (onDeleted) onDeleted(note.id)
      } else {
        toast.add({
          title: 'Delete Failed',
          description: res.error || 'Could not delete note.',
          type: 'error',
        })
      }
    })
  }

  const plainPreview = (note.plain_text || '')
    .replace(/\s+/g, ' ')
    .trim()

  const wordCount = plainPreview
    ? plainPreview.split(/\s+/).filter(Boolean).length
    : 0

  return (
    <>
      <Card className="group relative flex flex-col justify-between cursor-pointer transition-all hover:shadow-md hover:ring-foreground/20">
        <CardHeader className="min-w-0 pb-2">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
              <NotebookText className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <CardTitle className="truncate text-base font-semibold">
                <Link
                  href={`/notes/${note.id}`}
                  className="block truncate after:absolute after:inset-0 after:z-0 hover:underline group-hover:text-primary transition-colors focus:outline-none"
                  title={note.title}
                >
                  {note.title}
                </Link>
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Calendar className="size-3" />
                {formatDate(note.updated_at || note.created_at)}
              </CardDescription>
            </div>
          </div>

          <CardAction className="relative z-10 shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="opacity-70 group-hover:opacity-100"
                  />
                }
              >
                <MoreVertical className="size-4" />
                <span className="sr-only">Actions</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem
                  onClick={() => setEditOpen(true)}
                  className="cursor-pointer"
                >
                  <Pencil className="mr-2 size-4" />
                  <span>Rename & Tags</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleExportPdf}
                  disabled={isExporting}
                  className="cursor-pointer"
                >
                  <FileDown className="mr-2 size-4" />
                  <span>{isExporting ? 'Exporting...' : 'Export as PDF'}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                  <Trash2 className="mr-2 size-4 text-destructive" />
                  <span className="font-medium text-destructive">Delete Note</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>

        <CardContent className="flex-1 space-y-2.5 py-2">
          {/* Note Snippet Preview */}
          {plainPreview ? (
            <p className="line-clamp-2 text-xs text-muted-foreground leading-relaxed">
              {plainPreview}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground/50 italic">
              Empty note — click to start writing or scanning...
            </p>
          )}

          {/* Tags */}
          {note.tags && note.tags.length > 0 ? (
            <div className="relative z-10 flex flex-wrap gap-1.5 pt-0.5">
              {note.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="cursor-pointer text-[11px] transition-colors hover:bg-muted"
                  onClick={(e) => {
                    e.stopPropagation()
                    onTagClick?.(tag)
                  }}
                >
                  #{tag}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground/60 italic">No tags added</p>
          )}
        </CardContent>

        <CardFooter className="flex items-center text-xs text-muted-foreground pt-3">
          <div className="flex items-center gap-1 text-[11px]">
            <AlignLeft className="size-3.5 text-primary" />
            <span>
              {wordCount > 0
                ? `${wordCount} ${wordCount === 1 ? 'word' : 'words'}`
                : 'No content yet'}
            </span>
          </div>
        </CardFooter>
      </Card>

      {/* Edit Title & Tags Modal */}
      <EditNoteDialog
        note={note}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSuccess={onUpdated}
        availableTags={availableTags}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Note</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">
                &ldquo;{note.title}&rdquo;
              </span>
              ? This will permanently remove the note and all its contents.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              className="gap-1.5 hover:bg-red-700 dark:hover:bg-red-600 hover:shadow-md transition-all active:scale-[0.98]"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />
                  Delete Note
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
