'use client'

import Link from 'next/link'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card'
import { Badge } from '@/src/components/ui/badge'
import { Button } from '@/src/components/ui/button'
import type {
  UnifiedWorkspaceItem,
  WorkspaceFeedFilter,
} from '@/src/types/dashboard'
import { formatDate } from './dashboard-utils'
import {
  ArrowRight,
  Calendar,
  FileText,
  NotebookText,
  Plus,
  SearchX,
  UploadCloud,
  X,
} from 'lucide-react'

interface RecentWorkspaceFeedProps {
  items: UnifiedWorkspaceItem[]
  totalWorkspaceCount: number
  feedFilter: WorkspaceFeedFilter
  onFeedFilterChange: (filter: WorkspaceFeedFilter) => void
  selectedTag: string
  onTagSelect: (tag: string) => void
  searchQuery: string
  onClearFilters: () => void
  onUploadPdf: () => void
  onCreateNote: () => void
}

const FILTER_OPTIONS: { value: WorkspaceFeedFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pdf', label: 'PDFs' },
  { value: 'note', label: 'Notes' },
]

export function RecentWorkspaceFeed({
  items,
  totalWorkspaceCount,
  feedFilter,
  onFeedFilterChange,
  selectedTag,
  onTagSelect,
  searchQuery,
  onClearFilters,
  onUploadPdf,
  onCreateNote,
}: RecentWorkspaceFeedProps) {
  const hasActiveFilters =
    feedFilter !== 'all' || selectedTag !== 'all' || searchQuery.trim() !== ''

  const visibleItems = items.slice(0, 12)

  return (
    <Card className="[content-visibility:auto] [contain-intrinsic-size:auto_520px] gap-2.5">
      <CardHeader className="gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base font-semibold">
                Continue Studying
              </CardTitle>
              <Badge variant="secondary" className="text-[11px] font-medium">
                {items.length}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Recently updated PDFs and notes across your workspace.
            </CardDescription>
          </div>

          <div
            role="group"
            aria-label="Filter recent items by type"
            className="flex items-center gap-1.5"
          >
            {FILTER_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant={feedFilter === option.value ? 'default' : 'outline'}
                size="xs"
                onClick={() => onFeedFilterChange(option.value)}
                className="rounded-full text-xs"
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        {(selectedTag !== 'all' || searchQuery.trim() !== '') && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-muted-foreground">Active filters:</span>
            {searchQuery.trim() && (
              <Badge variant="secondary" className="gap-1 text-xs font-normal">
                Search: &ldquo;{searchQuery.trim()}&rdquo;
              </Badge>
            )}
            {selectedTag !== 'all' && (
              <Badge
                variant="secondary"
                className="cursor-pointer gap-1 text-xs"
                onClick={() => onTagSelect('all')}
              >
                #{selectedTag}
                <X className="size-3" />
              </Badge>
            )}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onClearFilters}
              className="h-6 px-2 text-xs text-muted-foreground"
            >
              Clear all
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {totalWorkspaceCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <NotebookText className="size-6" />
            </div>
            <h3 className="text-base font-semibold">
              Your Sonic Ink workspace is empty
            </h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Upload a PDF to start sound-reactive highlighting, or create a
              rich study note with AI scan support.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button type="button" size="sm" onClick={onUploadPdf} className="gap-1.5">
                <UploadCloud className="size-3.5" />
                Upload PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCreateNote}
                className="gap-1.5"
              >
                <Plus className="size-3.5" />
                New Note
              </Button>
            </div>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <SearchX className="size-5" />
            </div>
            <h3 className="text-sm font-semibold">No matching items</h3>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Try adjusting your search query, type filter, or selected tag.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClearFilters}
                className="mt-3"
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleItems.map((item) => {
              const isPdf = item.type === 'pdf'
              return (
                <article
                  key={`${item.type}-${item.id}`}
                  className="group relative flex flex-col gap-2.5 rounded-xl border bg-background/60 p-3.5 transition-all hover:bg-muted/40 hover:shadow-sm hover:ring-1 hover:ring-foreground/15 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
                      {isPdf ? (
                        <FileText className="size-4" />
                      ) : (
                        <NotebookText className="size-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={isPdf ? 'secondary' : 'outline'}
                          className="h-4 px-1.5 text-[10px] font-medium uppercase tracking-wide"
                        >
                          {isPdf ? 'PDF' : 'Note'}
                        </Badge>
                        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">
                          <Link
                            href={item.href}
                            className="after:absolute after:inset-0 after:z-0 hover:underline group-hover:text-primary focus:outline-none"
                            title={item.title}
                          >
                            {item.title}
                          </Link>
                        </h3>
                      </div>

                      {item.secondaryPreview && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {item.secondaryPreview}
                        </p>
                      )}

                      {item.tags.length > 0 && (
                        <div className="relative z-10 flex flex-wrap gap-1 pt-0.5">
                          {item.tags.map((tag) => {
                            const isSelected =
                              selectedTag.toLowerCase() === tag.toLowerCase()
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onTagSelect(isSelected ? 'all' : tag)
                                }}
                                className="focus:outline-none"
                              >
                                <Badge
                                  variant={isSelected ? 'default' : 'secondary'}
                                  className="cursor-pointer text-[10px] transition-colors hover:bg-muted"
                                >
                                  #{tag}
                                </Badge>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-col sm:items-end sm:justify-start sm:gap-1">
                    <span className="font-medium text-foreground/80">
                      {item.metricLabel}
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <Calendar className="size-3" />
                      {formatDate(item.updatedAt)}
                    </span>
                  </div>
                </article>
              )
            })}

            {items.length > visibleItems.length && (
              <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                <span>
                  Showing {visibleItems.length} of {items.length} items
                </span>
                <div className="flex items-center gap-3">
                  <Link
                    href="/highlight"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    All PDFs
                    <ArrowRight className="size-3" />
                  </Link>
                  <Link
                    href="/notes"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    All Notes
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
