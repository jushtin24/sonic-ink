'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import { TextNoteStyle } from '@/src/types/highlight'
import { Trash2, Loader2 } from 'lucide-react'

export interface TextNoteModalState {
  pageNumber: number
  textId: string | null
  text: string
  x: number
  y: number
  color: string
  fontSize: number
  style: TextNoteStyle
}

interface AnnotatorDialogsProps {
  docTitle: string

  // Unsaved Changes Leave Modal
  unsavedLeaveOpen: boolean
  setUnsavedLeaveOpen: (open: boolean) => void
  onLeaveWithoutSaving: () => void
  onSaveAndLeave: () => void

  // Delete Document Modal
  deleteConfirmOpen: boolean
  setDeleteConfirmOpen: (open: boolean) => void
  isDeleting: boolean
  onConfirmDelete: () => void
}

export function AnnotatorDialogs({
  docTitle,
  unsavedLeaveOpen,
  setUnsavedLeaveOpen,
  onLeaveWithoutSaving,
  onSaveAndLeave,
  deleteConfirmOpen,
  setDeleteConfirmOpen,
  isDeleting,
  onConfirmDelete,
}: AnnotatorDialogsProps) {
  return (
    <>
      {/* Unsaved Changes Leave Confirmation Modal */}
      <Dialog open={unsavedLeaveOpen} onOpenChange={setUnsavedLeaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved highlights and notes on this document. If you
              leave now, your recent markings will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              onClick={() => setUnsavedLeaveOpen(false)}
            >
              Keep Editing
            </Button>
            <Button
              variant="outline"
              onClick={onLeaveWithoutSaving}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30"
            >
              Leave Without Saving
            </Button>
            <Button onClick={onSaveAndLeave}>Save & Leave</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete &ldquo;{docTitle}
              &rdquo;? This cannot be undone.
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
              onClick={onConfirmDelete}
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

