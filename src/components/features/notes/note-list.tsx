'use client'

import * as React from 'react'
import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import type { NoteDocument, NoteDocumentListItem } from '@/src/types/notes'
import { NoteCard } from './note-card'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Badge } from '@/src/components/ui/badge'
import {
  Search,
  Plus,
  NotebookText,
  X,
  SlidersHorizontal,
} from 'lucide-react'

const CreateNoteDialog = dynamic(
  () => import('./create-note-dialog').then((m) => m.CreateNoteDialog),
  { ssr: false }
)

interface NoteListProps {
  initialNotes: NoteDocumentListItem[]
  initialTags?: string[]
}

export function NoteList({ initialNotes }: NoteListProps) {
  const [notes, setNotes] = useState<NoteDocumentListItem[]>(initialNotes)
  const [prevInitial, setPrevInitial] = useState(initialNotes)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string>('all')
  const [createOpen, setCreateOpen] = useState(false)

  if (prevInitial !== initialNotes) {
    setPrevInitial(initialNotes)
    setNotes(initialNotes)
  }

  // Compute unique tags strictly from current notes
  const allTags = useMemo(() => {
    const set = new Set<string>()
    notes.forEach((n) => {
      n.tags?.forEach((t) => {
        if (t && t.trim()) set.add(t.trim().toLowerCase())
      })
    })
    return Array.from(set).sort()
  }, [notes])

  // Filtered notes
  const filteredNotes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return notes.filter((note) => {
      const matchesSearch =
        q === '' ||
        note.title.toLowerCase().includes(q) ||
        (note.plain_text && note.plain_text.toLowerCase().includes(q))

      const matchesTag =
        selectedTag === 'all' ||
        (note.tags &&
          note.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase()))

      return matchesSearch && matchesTag
    })
  }, [notes, searchQuery, selectedTag])

  const handleDeleted = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id))
  }

  const handleUpdated = (updated: NoteDocument) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === updated.id
          ? {
              ...n,
              title: updated.title,
              tags: updated.tags,
              plain_text: updated.plain_text,
              updated_at: updated.updated_at,
            }
          : n
      )
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
          <p className="text-sm text-muted-foreground">
            Write rich study notes and extract text from PDFs or images with AI.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2 shrink-0">
          <Plus className="size-4" />
          <span>New Note</span>
        </Button>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes by title or content..."
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <SlidersHorizontal className="size-4 text-muted-foreground shrink-0 hidden sm:block" />
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant={selectedTag === 'all' ? 'default' : 'outline'}
                size="xs"
                onClick={() => setSelectedTag('all')}
                className="rounded-full text-xs"
              >
                All
              </Button>
              {allTags.map((tag) => {
                const isSelected =
                  selectedTag.toLowerCase() === tag.toLowerCase()
                return (
                  <Button
                    key={tag}
                    variant={isSelected ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => setSelectedTag(isSelected ? 'all' : tag)}
                    className="rounded-full text-xs"
                  >
                    #{tag}
                  </Button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Selected Filter Indicator */}
      {selectedTag !== 'all' && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Filtering by tag:</span>
          <Badge variant="secondary" className="gap-1 pr-1">
            #{selectedTag}
            <button
              onClick={() => setSelectedTag('all')}
              className="rounded-full hover:bg-destructive/10 hover:text-destructive p-0.5 transition-colors"
            >
              <X className="size-3" />
            </button>
          </Badge>
          <button
            onClick={() => setSelectedTag('all')}
            className="text-xs text-primary hover:underline"
          >
            Clear tag filter
          </button>
        </div>
      )}

      {/* Note Grid or Empty State */}
      {filteredNotes.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDeleted={handleDeleted}
              onUpdated={handleUpdated}
              onTagClick={(tag) => setSelectedTag(tag)}
              availableTags={allTags}
            />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 px-4 text-center">
          <div className="mb-4 rounded-full bg-primary/10 p-4 text-primary">
            <NotebookText className="size-8" />
          </div>
          <h3 className="text-lg font-semibold">No notes created yet</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Create your first note to start writing with the rich-text editor and scanning PDFs or images with AI.
          </p>
          <Button
            onClick={() => setCreateOpen(true)}
            className="mt-6 gap-2"
          >
            <Plus className="size-4" />
            <span>Create your first note</span>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 px-4 text-center">
          <p className="text-sm font-medium">No notes match your search or filter</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try adjusting your search query or clearing tag filters.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('')
              setSelectedTag('all')
            }}
            className="mt-4"
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* Create Note Dialog */}
      {createOpen && (
        <CreateNoteDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          availableTags={allTags}
        />
      )}
    </div>
  )
}
