'use client'

import * as React from 'react'
import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import type {
  HighlightDocument,
  HighlightDocumentListItem,
} from '@/src/types/highlight'
import { DocumentCard } from './document-card'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Badge } from '@/src/components/ui/badge'
import {
  Search,
  Plus,
  FileText,
  X,
  SlidersHorizontal,
} from 'lucide-react'

const UploadDialog = dynamic(
  () => import('./upload-dialog').then((m) => m.UploadDialog),
  { ssr: false }
)

interface DocumentListProps {
  initialDocuments: HighlightDocumentListItem[]
  initialTags?: string[]
}

export function DocumentList({
  initialDocuments,
}: DocumentListProps) {
  const [documents, setDocuments] = useState<HighlightDocumentListItem[]>(initialDocuments)
  const [prevInitial, setPrevInitial] = useState(initialDocuments)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string>('all')
  const [uploadOpen, setUploadOpen] = useState(false)

  if (prevInitial !== initialDocuments) {
    setPrevInitial(initialDocuments)
    setDocuments(initialDocuments)
  }

  // Compute unique tags strictly from current documents
  const allTags = useMemo(() => {
    const set = new Set<string>()
    documents.forEach((d) => {
      d.tags?.forEach((t) => {
        if (t && t.trim()) set.add(t.trim().toLowerCase())
      })
    })
    return Array.from(set).sort()
  }, [documents])

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        doc.title.toLowerCase().includes(searchQuery.toLowerCase().trim())

      const matchesTag =
        selectedTag === 'all' ||
        (doc.tags &&
          doc.tags.some(
            (t) => t.toLowerCase() === selectedTag.toLowerCase()
          ))

      return matchesSearch && matchesTag
    })
  }, [documents, searchQuery, selectedTag])

  const handleDeleted = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id))
  }

  const handleUpdated = (updated: HighlightDocument) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === updated.id
          ? {
              ...d,
              title: updated.title,
              tags: updated.tags,
              updated_at: updated.updated_at,
            }
          : d
      )
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Highlight Documents</h1>
          <p className="text-sm text-muted-foreground">
            Annotate PDFs with sound-reactive highlighters, pen ink, and text notes.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="gap-2 shrink-0">
          <Plus className="size-4" />
          <span>Upload PDF</span>
        </Button>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by title..."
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
                const isSelected = selectedTag.toLowerCase() === tag.toLowerCase()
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

      {/* Document Grid or Empty State */}
      {filteredDocuments.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onDeleted={handleDeleted}
              onUpdated={handleUpdated}
              onTagClick={(tag) => setSelectedTag(tag)}
              availableTags={allTags}
            />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 px-4 text-center">
          <div className="mb-4 rounded-full bg-primary/10 p-4 text-primary">
            <FileText className="size-8" />
          </div>
          <h3 className="text-lg font-semibold">No PDF documents uploaded yet</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Upload your first PDF document to start highlighting with interactive Minecraft sound effects, writing text, and drawing.
          </p>
          <Button
            onClick={() => setUploadOpen(true)}
            className="mt-6 gap-2"
          >
            <Plus className="size-4" />
            <span>Upload your first PDF</span>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 px-4 text-center">
          <p className="text-sm font-medium">No documents match your search or filter</p>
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

      {/* Upload Dialog */}
      {uploadOpen && (
        <UploadDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          availableTags={allTags}
        />
      )}
    </div>
  )
}

