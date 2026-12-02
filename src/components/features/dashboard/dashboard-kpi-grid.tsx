'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/src/components/ui/tooltip'
import type { DashboardKpiMetrics } from '@/src/types/dashboard'
import { formatFileSize } from './dashboard-utils'
import { FileText, Highlighter, NotebookText, Tags } from 'lucide-react'

interface DashboardKpiGridProps {
  metrics: DashboardKpiMetrics
}

export function DashboardKpiGrid({ metrics }: DashboardKpiGridProps) {
  return (
    <section
      aria-label="Study workspace overview"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* PDF Documents */}
      <Card size="sm" className="transition-all hover:ring-foreground/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            PDF Documents
          </CardTitle>
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <FileText className="size-3.5" />
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          <div className="text-2xl font-bold tracking-tight">
            {metrics.totalPdfs}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatFileSize(metrics.totalStorageBytes)} stored ·{' '}
            {metrics.annotatedPdfsCount} annotated
          </p>
        </CardContent>
      </Card>

      {/* Study Notes */}
      <Card size="sm" className="transition-all hover:ring-foreground/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Study Notes
          </CardTitle>
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <NotebookText className="size-3.5" />
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          <div className="text-2xl font-bold tracking-tight">
            {metrics.totalNotes}
          </div>
          <p className="text-xs text-muted-foreground">
            {metrics.totalWords.toLocaleString()}{' '}
            {metrics.totalWords === 1 ? 'word' : 'words'} written
          </p>
        </CardContent>
      </Card>

      {/* Total Annotations */}
      <Tooltip>
        <TooltipTrigger
          render={
            <Card
              size="sm"
              className="cursor-default transition-all hover:ring-foreground/20"
            />
          }
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Annotations
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Highlighter className="size-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold tracking-tight">
              {metrics.totalAnnotations.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {metrics.totalAnnotatedPages}{' '}
              {metrics.totalAnnotatedPages === 1 ? 'page' : 'pages'}
            </p>
          </CardContent>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6} className="text-xs">
          {metrics.totalHighlightStrokes} highlights · {metrics.totalPenStrokes}{' '}
          pen strokes · {metrics.totalTextAnnotations} text notes
        </TooltipContent>
      </Tooltip>

      {/* Active Tags */}
      <Card size="sm" className="transition-all hover:ring-foreground/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Active Tags
          </CardTitle>
          <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Tags className="size-3.5" />
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          <div className="text-2xl font-bold tracking-tight">
            {metrics.totalUniqueTags}
          </div>
          <p className="text-xs text-muted-foreground">
            {metrics.sharedTagsCount} shared across PDFs &amp; Notes
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
