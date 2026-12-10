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
import type { ExtractedNoteTask } from '@/src/types/dashboard'
import { CheckCircle2, ListTodo, Plus, Square } from 'lucide-react'

interface PendingTasksCardProps {
  pendingTasks: ExtractedNoteTask[]
  completedCount: number
  totalCount: number
  onCreateNote: () => void
}

export function PendingTasksCard({
  pendingTasks,
  completedCount,
  totalCount,
  onCreateNote,
}: PendingTasksCardProps) {
  const visibleTasks = pendingTasks.slice(0, 6)

  return (
    <Card className="gap-2.5">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <ListTodo className="size-4 text-primary" />
              Tasks from Notes
            </CardTitle>
            <CardDescription className="text-xs">
              Unchecked checklist items parsed from your study notes.
            </CardDescription>
          </div>
          {totalCount > 0 && (
            <Badge variant="secondary" className="text-[11px] tabular-nums">
              {completedCount}/{totalCount} done
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {totalCount === 0 ? (
          <div className="space-y-3 py-3 text-center">
            <p className="text-xs text-muted-foreground">
              No task checklists found yet. Add a task list in any note using{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                /task
              </code>{' '}
              or the toolbar checkbox button.
            </p>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onCreateNote}
              className="gap-1"
            >
              <Plus className="size-3" />
              New Note
            </Button>
          </div>
        ) : pendingTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <CheckCircle2 className="mb-1.5 size-6 text-primary" />
            <p className="text-xs font-medium">All {totalCount} tasks completed!</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Every checklist item across your notes is checked off.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start justify-between gap-2.5 rounded-lg border bg-background/60 p-2.5 text-xs"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <Square className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  <span className="line-clamp-2 leading-relaxed text-foreground">
                    {task.text}
                  </span>
                </div>
                <Link href={`/notes/${task.noteId}`} className="shrink-0">
                  <Badge
                    variant="outline"
                    className="max-w-28 truncate text-[10px] hover:bg-muted"
                    title={task.noteTitle}
                  >
                    {task.noteTitle}
                  </Badge>
                </Link>
              </div>
            ))}

            {pendingTasks.length > visibleTasks.length && (
              <p className="pt-1 text-center text-[11px] text-muted-foreground">
                +{pendingTasks.length - visibleTasks.length} more pending{' '}
                {pendingTasks.length - visibleTasks.length === 1
                  ? 'task'
                  : 'tasks'}{' '}
                across your notes
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
