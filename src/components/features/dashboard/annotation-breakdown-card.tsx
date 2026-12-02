'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card'
import { Badge } from '@/src/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/src/components/ui/tooltip'
import type { AnnotationBreakdownItem } from '@/src/types/dashboard'
import { Highlighter } from 'lucide-react'

interface AnnotationBreakdownCardProps {
  total: number
  items: AnnotationBreakdownItem[]
  annotatedPages: number
}

export function AnnotationBreakdownCard({
  total,
  items,
  annotatedPages,
}: AnnotationBreakdownCardProps) {
  const activeItems = items.filter((item) => item.count > 0)

  return (
    <Card className="gap-2.5">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Highlighter className="size-4 text-primary" />
              Highlighter &amp; Ink Breakdown
            </CardTitle>
            <CardDescription className="text-xs">
              {total > 0
                ? `${total.toLocaleString()} total marks across ${annotatedPages} ${
                    annotatedPages === 1 ? 'page' : 'pages'
                  }`
                : 'Annotation distribution by tool and sound color'}
            </CardDescription>
          </div>
          {total > 0 && (
            <Badge variant="secondary" className="text-[11px]">
              {total} marks
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {total === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Open any PDF in Highlight to draw sound-reactive highlights, pen
            ink, or text notes.
          </p>
        ) : (
          <>
            {/* Proportional Multi-Segment Bar */}
            <div
              role="img"
              aria-label="Annotation distribution bar"
              className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
            >
              {activeItems.map((item) => {
                const widthPercent = (item.count / total) * 100
                return (
                  <Tooltip key={item.key}>
                    <TooltipTrigger
                      render={
                        <div
                          className="h-full transition-opacity hover:opacity-85"
                          style={{
                            width: `${widthPercent}%`,
                            backgroundColor: item.colorHex,
                          }}
                        />
                      }
                    />
                    <TooltipContent side="top" sideOffset={6} className="text-xs">
                      {item.label}: {item.count} ({item.percentage}%)
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-lg border bg-background/60 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20"
                      style={{ backgroundColor: item.colorHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-foreground/90">
                      {item.label}
                    </span>
                  </div>
                  <div className="ml-2 flex shrink-0 items-center gap-1.5">
                    <span className="tabular-nums text-muted-foreground">
                      {item.count}
                    </span>
                    <Badge
                      variant="outline"
                      className="h-4 px-1 text-[10px] tabular-nums"
                    >
                      {item.percentage}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
