'use client'

import * as React from 'react'
import { useState, useEffect, useCallback, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Highlight from '@tiptap/extension-highlight'
import Underline from '@tiptap/extension-underline'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { TableKit } from '@tiptap/extension-table'
import { ColumnBlock, ColumnItem } from './column-extension'
import { NoteDocument } from '@/src/types/notes'
import { updateNoteDocument, deleteNoteDocument } from '@/src/app/actions/notes'
import { NoteHeader } from './note-header'
import { TiptapToolbar } from './tiptap-toolbar'
import { AiScanDialog } from './ai-scan-dialog'
import { Badge } from '@/src/components/ui/badge'
import { Button } from '@/src/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/src/components/ui/popover'
import {
  Tag as TagIcon,
  Plus,
  X,
  Loader2,
  Trash2,
} from 'lucide-react'

const EDITOR_EXTENSIONS = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
  }),
  Placeholder.configure({
    placeholder:
      'Start writing your note here, or click "AI Scan PDF / Image" above to extract text from files...',
  }),
  Highlight.configure({
    multicolor: false,
  }),
  Underline,
  TaskList,
  TaskItem.configure({
    nested: true,
  }),
  TableKit.configure({
    table: {
      resizable: true,
    },
  }),
  ColumnBlock,
  ColumnItem,
]

interface NoteEditorProps {
  initialNote: NoteDocument
  availableTags?: string[]
}

export function NoteEditor({
  initialNote,
  availableTags = [],
}: NoteEditorProps) {
  const router = useRouter()

  const [title, setTitle] = useState(initialNote.title)
  const [tags, setTags] = useState<string[]>(initialNote.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false)

  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [aiScanOpen, setAiScanOpen] = useState(false)
  const [unsavedLeaveOpen, setUnsavedLeaveOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, startDeleteTransition] = useTransition()

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: EDITOR_EXTENSIONS,
      content: initialNote.content || '',
      editorProps: {
        attributes: {
          class:
            'tiptap-editor-content min-h-[55vh] w-full focus:outline-none text-sm sm:text-base leading-relaxed',
        },
      },
      onUpdate: () => {
        setIsDirty(true)
        setSaveSuccess(false)
      },
    },
    [initialNote.id, EDITOR_EXTENSIONS]
  )

  // Warn before closing browser tab if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  const handleSave = useCallback(async () => {
    if (!editor || isSaving) return false

    const htmlContent = editor.getHTML()
    const plainText = editor.getText({ blockSeparator: ' ' }).trim()
    const cleanTitle = title.trim() || 'Untitled Note'

    setIsSaving(true)
    try {
      const res = await updateNoteDocument(initialNote.id, {
        title: cleanTitle,
        tags,
        content: htmlContent,
        plain_text: plainText,
      })

      if (res.success) {
        setTitle(cleanTitle)
        setIsDirty(false)
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 2500)
        return true
      }
      return false
    } finally {
      setIsSaving(false)
    }
  }, [editor, isSaving, title, tags, initialNote.id])

  // Keyboard shortcut Cmd+S / Ctrl+S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (isDirty && !isSaving) {
          handleSave()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDirty, isSaving, handleSave])

  const handleAddTag = (rawTag: string) => {
    const normalized = rawTag.trim().toLowerCase()
    if (normalized && !tags.includes(normalized)) {
      setTags((prev) => [...prev, normalized])
      setIsDirty(true)
      setSaveSuccess(false)
    }
    setTagInput('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove))
    setIsDirty(true)
    setSaveSuccess(false)
  }

  const handleInsertExtractedHtml = (extractedHtml: string) => {
    if (!editor) return
    editor.chain().focus().insertContent(extractedHtml).run()
    setIsDirty(true)
    setSaveSuccess(false)
  }

  const handleBack = () => {
    if (isDirty) {
      setUnsavedLeaveOpen(true)
    } else {
      router.push('/notes')
    }
  }

  const handleDelete = () => {
    startDeleteTransition(async () => {
      const res = await deleteNoteDocument(initialNote.id)
      if (res.success) {
        setDeleteConfirmOpen(false)
        router.push('/notes')
      }
    })
  }

  const unselectedAvailableTags = availableTags.filter(
    (t) =>
      !tags.includes(t.toLowerCase()) &&
      (!tagInput.trim() || t.toLowerCase().includes(tagInput.trim().toLowerCase()))
  )

  return (
    <div className="flex flex-col h-full min-w-0 space-y-4">
      {/* Top Action Header */}
      <NoteHeader
        onBack={handleBack}
        isDirty={isDirty}
        isSaving={isSaving}
        saveSuccess={saveSuccess}
        onSave={handleSave}
        onOpenDeleteConfirm={() => setDeleteConfirmOpen(true)}
      />

      {/* Main Note Document Container */}
      <div className="mx-auto w-full max-w-4xl flex-1 flex flex-col space-y-4 pb-12">
        {/* Note Metadata Header: Title + Tags */}
        <div className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6 shadow-2xs">
          {/* Inline Note Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setIsDirty(true)
              setSaveSuccess(false)
            }}
            placeholder="Untitled Note"
            className="w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
          />

          {/* Inline Tags Row */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/60">
            <TagIcon className="size-3.5 text-muted-foreground mr-1 shrink-0" />

            {tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="gap-1 pr-1 text-xs"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="rounded-full hover:bg-destructive/10 hover:text-destructive p-0.5 transition-colors"
                  title={`Remove #${tag}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}

            {/* Add Tag Popover */}
            <Popover open={tagPopoverOpen} onOpenChange={setTagPopoverOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                  />
                }
              >
                <Plus className="size-3" />
                <span>Add Tag</span>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-3 space-y-2.5">
                <div className="text-xs font-semibold">Add Note Tag</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && tagInput.trim()) {
                        e.preventDefault()
                        handleAddTag(tagInput)
                      }
                    }}
                    placeholder="e.g. biology, exam"
                    className="flex-1 rounded-md border bg-background px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => handleAddTag(tagInput)}
                    disabled={!tagInput.trim()}
                  >
                    Add
                  </Button>
                </div>

                {unselectedAvailableTags.length > 0 && (
                  <div className="space-y-1 pt-1 border-t">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Existing tags:
                    </span>
                    <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                      {unselectedAvailableTags.map((existingTag) => (
                        <button
                          key={existingTag}
                          type="button"
                          onClick={() => handleAddTag(existingTag)}
                          className="inline-flex items-center gap-0.5 rounded border border-dashed px-1.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary/50 hover:bg-primary/10 hover:text-primary transition-colors"
                        >
                          <Plus className="size-2.5" />
                          <span>#{existingTag}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Sticky Tiptap Formatting Toolbar */}
        <TiptapToolbar
          editor={editor}
          onOpenAiScan={() => setAiScanOpen(true)}
        />

        {/* Tiptap Rich-Text Editor Surface */}
        <div
          onClick={() => editor?.commands.focus()}
          className="flex-1 rounded-2xl border bg-card p-5 sm:p-8 shadow-2xs cursor-text"
        >
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* AI Multi-File & Page-Rotation Scanner Modal */}
      <AiScanDialog
        open={aiScanOpen}
        onOpenChange={setAiScanOpen}
        onInsertExtractedHtml={handleInsertExtractedHtml}
      />

      {/* Unsaved Changes Confirmation Dialog */}
      <Dialog open={unsavedLeaveOpen} onOpenChange={setUnsavedLeaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes in your note. Would you like to save them before leaving?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setUnsavedLeaveOpen(false)}
            >
              Keep Editing
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setUnsavedLeaveOpen(false)
                router.push('/notes')
              }}
            >
              Leave Without Saving
            </Button>
            <Button
              onClick={async () => {
                const ok = await handleSave()
                if (ok) {
                  setUnsavedLeaveOpen(false)
                  router.push('/notes')
                }
              }}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save & Leave'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Note Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Note</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">
                &ldquo;{title || initialNote.title}&rdquo;
              </span>
              ? This action cannot be undone.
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
              className="gap-1.5"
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
    </div>
  )
}
