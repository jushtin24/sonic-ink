'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card'
import { Badge } from '@/src/components/ui/badge'
import { Button } from '@/src/components/ui/button'
import type { TopicTagStat } from '@/src/types/dashboard'
import { ArrowUpRight, Tags } from 'lucide-react'

interface TopicExplorerCardProps {
  tagStats: TopicTagStat[]
  selectedTag: string
  onSelectTag: (tag: string) => void
  onInspectTag: (tag: string) => void
}

export function TopicExplorerCard({
  tagStats,
  selectedTag,
  onSelectTag,
  onInspectTag,
}: TopicExplorerCardProps) {
  const visibleTags = tagStats.slice(0, 8)

  return (
    <Card className="gap-2.5">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Tags className="size-4 text-primary" />
              Topic Explorer
            </CardTitle>
            <CardDescription className="text-xs">
              Click a tag to filter, or open all linked PDFs &amp; notes.
            </CardDescription>
          </div>
          {tagStats.length > 0 && (
            <Badge variant="secondary" className="text-[11px]">
              {tagStats.length} tags
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {visibleTags.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Add tags to your PDFs and notes to organize topics across both
            workspaces.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleTags.map((stat) => {
              const isSelected =
                selectedTag.toLowerCase() === stat.tag.toLowerCase()
              const parts: string[] = []
              if (stat.pdfCount > 0) {
                parts.push(
                  `${stat.pdfCount} ${stat.pdfCount === 1 ? 'PDF' : 'PDFs'}`
                )
              }
              if (stat.noteCount > 0) {
                parts.push(
                  `${stat.noteCount} ${stat.noteCount === 1 ? 'Note' : 'Notes'}`
                )
              }

              return (
                <div
                  key={stat.tag}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-background/60 p-2 transition-colors hover:bg-muted/40"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTag(isSelected ? 'all' : stat.tag)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left focus:outline-none"
                  >
                    <Badge
                      variant={isSelected ? 'default' : 'secondary'}
                      className="max-w-36 truncate text-xs"
                    >
                      #{stat.tag}
                    </Badge>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {parts.join(' · ')}
                    </span>
                  </button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onInspectTag(stat.tag)}
                    title={`View all items tagged #${stat.tag}`}
                    aria-label={`Inspect topic #${stat.tag}`}
                  >
                    <ArrowUpRight className="size-3.5" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
