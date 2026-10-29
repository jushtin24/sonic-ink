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
import { TEXT_PRESET_COLORS } from './annotator-utils'
import { Trash2, Loader2 } from 'lucide-react'

export interface TextNoteModalState {
  pageNumber: number
  textId: string | null
  text: string
  x: number
  y: number
  color: string
  fontSize: number
}

interface AnnotatorDialogsProps {
  docTitle: string
  // Text Note Modal
  noteModal: TextNoteModalState | null
  setNoteModal: React.Dispatch<React.SetStateAction<TextNoteModalState | null>>
  onSaveTextNote: () => void
  onDeleteTextNote: (pageNumber: number, textId: string) => void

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
  noteModal,
  setNoteModal,
  onSaveTextNote,
  onDeleteTextNote,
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
      {/* Mobile-Friendly Text Note Editor Modal */}
      <Dialog
        open={noteModal !== null}
        onOpenChange={(open) => {
          if (!open) setNoteModal(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {noteModal?.textId ? 'Edit Note' : 'Add Note'}
            </DialogTitle>
            <DialogDescription>
              Write your note and adjust text styling.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <textarea
              value={noteModal?.text ?? ''}
              onChange={(e) =>
                setNoteModal((prev) =>
                  prev ? { ...prev, text: e.target.value } : null
                )
              }
              placeholder="Type your note here..."
              rows={3}
              className="w-full rounded-lg border bg-background p-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              autoFocus
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {/* Font Size Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Size:
                </span>
                {[14, 18, 24].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setNoteModal((prev) =>
                        prev ? { ...prev, fontSize: sz } : null
                      )
                    }
                    className={`h-7 px-2.5 rounded text-xs font-semibold border ${
                      noteModal?.fontSize === sz
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    {sz}px
                  </button>
                ))}
              </div>

              {/* Color Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground font-medium">
                  Color:
                </span>
                {TEXT_PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setNoteModal((prev) =>
                        prev ? { ...prev, color: c } : null
                      )
                    }
                    className={`size-6 rounded-full border transition-transform active:scale-95 ${
                      noteModal?.color === c
                        ? 'ring-2 ring-primary ring-offset-1'
                        : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row items-center justify-between sm:justify-between gap-2">
            {noteModal?.textId ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (noteModal?.pageNumber && noteModal?.textId) {
                    onDeleteTextNote(noteModal.pageNumber, noteModal.textId)
                  }
                  setNoteModal(null)
                }}
                className="text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <Trash2 className="size-3.5 mr-1" /> Delete Note
              </Button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNoteModal(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={onSaveTextNote}
                disabled={!noteModal?.text?.trim()}
              >
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

