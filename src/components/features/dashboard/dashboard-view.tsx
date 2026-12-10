'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { HighlightDocument } from '@/src/types/highlight'
import type { NoteDocument } from '@/src/types/notes'
import type { WorkspaceFeedFilter } from '@/src/types/dashboard'
import { UploadDialog } from '@/src/components/features/highlight/upload-dialog'
import { CreateNoteDialog } from '@/src/components/features/notes/create-note-dialog'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Badge } from '@/src/components/ui/badge'
import { Separator } from '@/src/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet'
import { TooltipProvider } from '@/src/components/ui/tooltip'
import {
  buildUnifiedWorkspaceItems,
  computeAnnotationBreakdown,
  computeDashboardKpis,
  computeTopicTagStats,
  extractTasksFromNotes,
  formatDate,
} from './dashboard-utils'
import { DashboardKpiGrid } from './dashboard-kpi-grid'
import { RecentWorkspaceFeed } from './recent-workspace-feed'
import { AnnotationBreakdownCard } from './annotation-breakdown-card'
import { PendingTasksCard } from './pending-tasks-card'
import { TopicExplorerCard } from './topic-explorer-card'
import {
  ArrowRight,
  FileText,
  Highlighter,
  NotebookText,
  Plus,
  Search,
  UploadCloud,
  X,
} from 'lucide-react'

interface DashboardViewProps {
  userName: string
  initialDocuments: HighlightDocument[]
  initialNotes: NoteDocument[]
}

export function DashboardView({
  userName,
  initialDocuments,
  initialNotes,
}: DashboardViewProps) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [feedFilter, setFeedFilter] = useState<WorkspaceFeedFilter>('all')
  const [selectedTag, setSelectedTag] = useState<string>('all')
  const [inspectedTag, setInspectedTag] = useState<string | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [createNoteOpen, setCreateNoteOpen] = useState(false)

  const displayName = userName.trim() || 'Study Partner'

  const kpis = useMemo(
    () => computeDashboardKpis(initialDocuments, initialNotes),
    [initialDocuments, initialNotes]
  )

  const unifiedItems = useMemo(
    () => buildUnifiedWorkspaceItems(initialDocuments, initialNotes),
    [initialDocuments, initialNotes]
  )

  const breakdown = useMemo(
    () => computeAnnotationBreakdown(initialDocuments),
    [initialDocuments]
  )

  const noteTasks = useMemo(
    () => extractTasksFromNotes(initialNotes),
    [initialNotes]
  )

  const tagStats = useMemo(
    () => computeTopicTagStats(initialDocuments, initialNotes),
    [initialDocuments, initialNotes]
  )

  const allAvailableTags = useMemo(
    () => tagStats.map((t) => t.tag).sort(),
    [tagStats]
  )

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const tagLower = selectedTag.toLowerCase()

    return unifiedItems.filter((item) => {
      const matchesType = feedFilter === 'all' || item.type === feedFilter

      const matchesTag =
        selectedTag === 'all' ||
        item.tags.some((t) => t.toLowerCase() === tagLower)

      const matchesSearch =
        q === '' ||
        item.title.toLowerCase().includes(q) ||
        (item.secondaryPreview &&
          item.secondaryPreview.toLowerCase().includes(q)) ||
        item.tags.some((t) => t.toLowerCase().includes(q))

      return matchesType && matchesTag && matchesSearch
    })
  }, [unifiedItems, feedFilter, selectedTag, searchQuery])

  const inspectedTagItems = useMemo(() => {
    if (!inspectedTag) return { pdfs: [], notes: [] }
    const target = inspectedTag.toLowerCase()
    const matching = unifiedItems.filter((item) =>
      item.tags.some((t) => t.toLowerCase() === target)
    )
    return {
      pdfs: matching.filter((item) => item.type === 'pdf'),
      notes: matching.filter((item) => item.type === 'note'),
    }
  }, [inspectedTag, unifiedItems])

  const handleClearFilters = () => {
    setSearchQuery('')
    setFeedFilter('all')
    setSelectedTag('all')
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Top Greeting & Quick Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-muted-foreground">
              {unifiedItems.length > 0
                ? `You have ${kpis.totalPdfs} ${
                    kpis.totalPdfs === 1 ? 'PDF' : 'PDFs'
                  } and ${kpis.totalNotes} ${
                    kpis.totalNotes === 1 ? 'note' : 'notes'
                  } in your Sonic Ink workspace.`
                : 'Your unified study command center for PDFs and AI-powered notes.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUploadOpen(true)}
              className="gap-1.5"
            >
              <UploadCloud className="size-4" />
              <span>Upload PDF</span>
            </Button>
            <Button
              type="button"
              onClick={() => setCreateNoteOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-4" />
              <span>New Note</span>
            </Button>
          </div>
        </div>

        {/* Global Unified Search + Quick Section Links */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across all PDFs, notes, snippets, and #tags..."
              className="pl-9 pr-9"
              aria-label="Global workspace search"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/highlight">
              <Button type="button" variant="ghost" size="sm" className="gap-1.5">
                <Highlighter className="size-3.5 text-primary" />
                <span>Highlight</span>
                <ArrowRight className="size-3" />
              </Button>
            </Link>
            <Link href="/notes">
              <Button type="button" variant="ghost" size="sm" className="gap-1.5">
                <NotebookText className="size-3.5 text-primary" />
                <span>Notes</span>
                <ArrowRight className="size-3" />
              </Button>
            </Link>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <DashboardKpiGrid metrics={kpis} />

        {/* Main 2-Column Content Split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 xl:col-span-8">
            <RecentWorkspaceFeed
              items={filteredItems}
              totalWorkspaceCount={unifiedItems.length}
              feedFilter={feedFilter}
              onFeedFilterChange={setFeedFilter}
              selectedTag={selectedTag}
              onTagSelect={setSelectedTag}
              searchQuery={searchQuery}
              onClearFilters={handleClearFilters}
              onUploadPdf={() => setUploadOpen(true)}
              onCreateNote={() => setCreateNoteOpen(true)}
            />
          </div>

          <aside
            aria-label="Study insights and topics"
            className="space-y-6 lg:col-span-5 xl:col-span-4"
          >
            <AnnotationBreakdownCard
              total={breakdown.total}
              items={breakdown.items}
              annotatedPages={kpis.totalAnnotatedPages}
            />

            <PendingTasksCard
              pendingTasks={noteTasks.pending}
              completedCount={noteTasks.completedCount}
              totalCount={noteTasks.totalCount}
              onCreateNote={() => setCreateNoteOpen(true)}
            />

            <TopicExplorerCard
              tagStats={tagStats}
              selectedTag={selectedTag}
              onSelectTag={setSelectedTag}
              onInspectTag={setInspectedTag}
            />
          </aside>
        </div>

        {/* Topic Inspector Sheet */}
        <Sheet
          open={inspectedTag !== null}
          onOpenChange={(open) => {
            if (!open) setInspectedTag(null)
          }}
        >
          <SheetContent side="right" className="overflow-y-auto sm:max-w-md">
            <SheetHeader>
              <SheetTitle className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge variant="default" className="max-w-full text-xs">
                  <span className="truncate">#{inspectedTag}</span>
                </Badge>
                <span>Topic Collection</span>
              </SheetTitle>
              <SheetDescription className="[overflow-wrap:anywhere]">
                All PDFs and study notes tagged with #{inspectedTag}.
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 px-4 pb-6">
              {/* PDFs under this tag */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <FileText className="size-3.5 text-primary" />
                    PDF Documents
                  </span>
                  <span>{inspectedTagItems.pdfs.length}</span>
                </div>
                {inspectedTagItems.pdfs.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    No PDFs tagged with #{inspectedTag}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inspectedTagItems.pdfs.map((doc) => (
                      <Link
                        key={doc.id}
                        href={doc.href}
                        onClick={() => setInspectedTag(null)}
                        className="flex items-center justify-between gap-2 rounded-lg border bg-background p-2.5 text-xs transition-colors hover:bg-muted/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {doc.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {doc.metricLabel}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatDate(doc.updatedAt)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Notes under this tag */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <NotebookText className="size-3.5 text-primary" />
                    Study Notes
                  </span>
                  <span>{inspectedTagItems.notes.length}</span>
                </div>
                {inspectedTagItems.notes.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    No notes tagged with #{inspectedTag}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inspectedTagItems.notes.map((note) => (
                      <Link
                        key={note.id}
                        href={note.href}
                        onClick={() => setInspectedTag(null)}
                        className="flex items-center justify-between gap-2 rounded-lg border bg-background p-2.5 text-xs transition-colors hover:bg-muted/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {note.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {note.metricLabel}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatDate(note.updatedAt)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Reuse existing Upload PDF & New Note Modals */}
        <UploadDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          availableTags={allAvailableTags}
          onSuccess={() => router.refresh()}
        />

        <CreateNoteDialog
          open={createNoteOpen}
          onOpenChange={setCreateNoteOpen}
          availableTags={allAvailableTags}
          onSuccess={() => router.refresh()}
        />
      </div>
    </TooltipProvider>
  )
}
