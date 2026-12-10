'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/src/components/ui/tooltip'
import {
  ChevronLeft,
  Save,
  Trash2,
  Check,
  Loader2,
  FileDown,
} from 'lucide-react'
import { cn } from 'cn'

interface NoteHeaderProps {
  onBack: () => void
  isDirty: boolean
  isSaving: boolean
  isExporting?: boolean
  saveSuccess: boolean
  lastSavedAt?: string | null
  onSave: () => void
  onExportPdf: () => void
  onOpenDeleteConfirm: () => void
}

export function NoteHeader({
  onBack,
  isDirty,
  isSaving,
  isExporting = false,
  saveSuccess,
  lastSavedAt,
  onSave,
  onExportPdf,
  onOpenDeleteConfirm,
}: NoteHeaderProps) {
  const isClient = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  const formattedSavedTime = React.useMemo(() => {
    if (!isClient || !lastSavedAt) return null
    const d = new Date(lastSavedAt)
    if (Number.isNaN(d.getTime())) return null
    return d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    })
  }, [isClient, lastSavedAt])

  return (
    <TooltipProvider delay={150}>
      <div className="flex items-center justify-between gap-2 border-b pb-3 shrink-0 select-none">
        {/* Left: Back Button + Unsaved Pill */}
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onBack}
                  className="gap-1 shrink-0 px-2 sm:px-3 active:scale-95 transition-all"
                />
              }
            >
              <ChevronLeft className="size-4" />
              <span>Back to Notes</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs">
              Return to Notes Library
            </TooltipContent>
          </Tooltip>

          {isDirty ? (
            <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0 border border-amber-500/20">
              <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Unsaved changes</span>
            </span>
          ) : formattedSavedTime ? (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
              <Check className="size-3 text-green-500" />
              <span>Saved {formattedSavedTime}</span>
            </span>
          ) : null}
        </div>

        {/* Right: Export PDF, Save, Delete */}
        <div className="flex items-center gap-1.5">
          {/* Export PDF Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onExportPdf}
                  disabled={isExporting}
                  className="gap-1.5 h-8 text-xs sm:text-sm active:scale-95 transition-all font-medium"
                />
              }
            >
              {isExporting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileDown className="size-3.5" />
              )}
              <span className="hidden sm:inline">
                {isExporting ? 'Exporting...' : 'Export PDF'}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs">
              Export Note to PDF
            </TooltipContent>
          </Tooltip>

          {/* Save Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant={isDirty ? 'default' : 'outline'}
                  size="sm"
                  onClick={onSave}
                  disabled={isSaving || !isDirty}
                  className={cn(
                    'gap-1.5 h-8 text-xs sm:text-sm active:scale-95 transition-all font-medium',
                    isDirty && 'shadow-xs ring-1 ring-primary/40'
                  )}
                />
              }
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : saveSuccess ? (
                <Check className="size-3.5 text-green-500" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>
                {isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save'}
              </span>
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              sideOffset={6}
              className="text-xs flex items-center gap-1.5"
            >
              <span>Save Note</span>
              <kbd className="rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[11px] font-mono font-bold shadow-xs">
                ⌘S
              </kbd>
            </TooltipContent>
          </Tooltip>

          {/* Delete Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenDeleteConfirm}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive size-8 active:scale-95 transition-all"
                />
              }
            >
              <Trash2 className="size-4 text-destructive" />
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              sideOffset={6}
              className="text-xs text-destructive"
            >
              Delete Note
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  )
}
