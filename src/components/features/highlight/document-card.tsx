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
import { HighlightDocument } from '@/src/types/highlight'
import { deleteHighlightDocument } from '@/src/app/actions/highlight'
import { EditDocumentDialog } from './edit-document-dialog'
import {
  FileText,
  MoreVertical,
  Pencil,
  Trash2,
  ExternalLink,
  Highlighter,
  Loader2,
  Calendar,
} from 'lucide-react'

interface DocumentCardProps {
  document: HighlightDocument
  onDeleted?: (id: string) => void
  onUpdated?: (updated: HighlightDocument) => void
  onTagClick?: (tag: string) => void
  availableTags?: string[]
}

export function DocumentCard({
  document,
  onDeleted,
  onUpdated,
  onTagClick,
  availableTags = [],
}: DocumentCardProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 KB'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  const handleDelete = () => {
    startDeleteTransition(async () => {
      const res = await deleteHighlightDocument(document.id)
      if (res.success) {
        setDeleteConfirmOpen(false)
        if (onDeleted) onDeleted(document.id)
      }
    })
  }

  // Count total marks / strokes
  const totalStrokes =
    document.annotations?.reduce(
      (sum, p) => sum + (p.strokes?.length || 0) + (p.texts?.length || 0),
      0
    ) || 0

  return (
    <>
      <Card className="group relative flex flex-col justify-between cursor-pointer transition-all hover:shadow-md hover:ring-foreground/20">
        <CardHeader className="pb-2">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
              <FileText className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <CardTitle className="truncate text-base font-semibold">
                <Link
                  href={`/highlight/${document.id}`}
                  className="after:absolute after:inset-0 after:z-0 hover:underline group-hover:text-primary transition-colors focus:outline-none"
                  title={document.title}
                >
                  {document.title}
                </Link>
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Calendar className="size-3" />
                {formatDate(document.updated_at || document.created_at)}
                <span className="opacity-40">•</span>
                <span>{formatFileSize(document.file_size)}</span>
              </CardDescription>
            </div>
          </div>

          <CardAction className="relative z-10">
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
                  render={<Link href={`/highlight/${document.id}`} className="cursor-pointer" />}
                >
                  <ExternalLink className="mr-2 size-4" />
                  <span>Open Editor</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setEditOpen(true)}
                  className="cursor-pointer"
                >
                  <Pencil className="mr-2 size-4" />
                  <span>Rename & Tags</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                  <Trash2 className="mr-2 size-4 text-destructive" />
                  <span className="font-medium text-destructive">Delete PDF</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>

        <CardContent className="flex-1 py-2">
          {document.tags && document.tags.length > 0 ? (
            <div className="relative z-10 flex flex-wrap gap-1.5">
              {document.tags.map((tag) => (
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
            <p className="text-xs text-muted-foreground/60 italic">No tags added</p>
          )}
        </CardContent>

        <CardFooter className="flex items-center text-xs text-muted-foreground pt-3">
          <div className="flex items-center gap-1 text-[11px]">
            <Highlighter className="size-3.5 text-primary" />
            <span>
              {totalStrokes > 0 ? `${totalStrokes} annotations` : 'No highlights yet'}
            </span>
          </div>
        </CardFooter>
      </Card>

      {/* Edit Title & Tags Modal */}
      <EditDocumentDialog
        document={document}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSuccess={onUpdated}
        availableTags={availableTags}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete PDF Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">&ldquo;{document.title}&rdquo;</span>? This will permanently remove the file and all its highlights.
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
                  Delete Document
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

