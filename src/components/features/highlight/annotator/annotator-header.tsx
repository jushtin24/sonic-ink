'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Slider } from '@/src/components/ui/slider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/src/components/ui/tooltip'
import {
  ChevronLeft,
  Save,
  Download,
  Trash2,
  Check,
  Loader2,
  Pencil,
  MoreVertical,
  Maximize2,
  FileText,
  ScrollText,
  RotateCcw,
  Volume2,
  Volume1,
  VolumeX,
} from 'lucide-react'
import { cn } from 'cn'

interface AnnotatorHeaderProps {
  docTitle: string
  title: string
  setTitle: (title: string) => void
  isEditingTitle: boolean
  setIsEditingTitle: (editing: boolean) => void
  onRename: () => void
  onBack: () => void
  isDirty: boolean
  isSaving: boolean
  saveSuccess: boolean
  onSave: () => void
  isDownloading: boolean
  pdfLoading: boolean
  onDownload: () => void
  onOpenDeleteConfirm: () => void
  onZoomFitWidth: () => void
  viewMode: 'single' | 'continuous'
  onToggleViewMode: () => void
  onClearPage: () => void
  isMuted: boolean
  volume: number
  onToggleMute: () => void
  onVolumeChange: (volume: number) => void
}

export function AnnotatorHeader({
  docTitle,
  title,
  setTitle,
  isEditingTitle,
  setIsEditingTitle,
  onRename,
  onBack,
  isDirty,
  isSaving,
  saveSuccess,
  onSave,
  isDownloading,
  pdfLoading,
  onDownload,
  onOpenDeleteConfirm,
  onZoomFitWidth,
  viewMode,
  onToggleViewMode,
  onClearPage,
  isMuted,
  volume,
  onToggleMute,
  onVolumeChange,
}: AnnotatorHeaderProps) {
  return (
    <TooltipProvider delay={150}>
      <div className="flex items-center justify-between gap-2 border-b pb-2 shrink-0 select-none">
        {/* Back and Title */}
        <div className="flex items-center gap-2 min-w-0">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onBack}
                  className="gap-1 shrink-0 px-2 sm:px-3 active:scale-95 transition-all duration-100 ease-out"
                />
              }
            >
              <ChevronLeft className="size-4" />
              <span className="hidden sm:inline">Back</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs">
              Return to Documents
            </TooltipContent>
          </Tooltip>

          <div className="flex items-center gap-1.5 min-w-0">
            {isEditingTitle ? (
              <div className="flex items-center gap-1.5">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onRename()
                    if (e.key === 'Escape') {
                      setTitle(docTitle)
                      setIsEditingTitle(false)
                    }
                  }}
                  className="h-8 text-sm sm:text-base font-semibold w-40 sm:w-64"
                  autoFocus
                />
                <Button size="xs" onClick={onRename} className="active:scale-95 transition-transform">
                  Save
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1 group min-w-0">
                <h1 className="truncate text-base sm:text-lg font-bold tracking-tight max-w-[120px] xs:max-w-[170px] sm:max-w-xs md:max-w-md">
                  {docTitle}
                </h1>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setIsEditingTitle(true)}
                        className="opacity-60 hover:opacity-100 shrink-0 active:scale-95 transition-all"
                      />
                    }
                  >
                    <Pencil className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                    Rename document
                  </TooltipContent>
                </Tooltip>
              </div>
            )}

            {/* Unsaved Changes Indicator */}
            {isDirty && (
              <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0 border border-amber-500/20">
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span className="hidden xs:inline">Unsaved</span>
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons: Sound Volume, Save, Download, More (Mobile) / Delete */}
        <div className="flex items-center gap-1.5">
          {/* Sound Volume Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 text-muted-foreground hover:text-foreground active:scale-95 transition-all duration-100 ease-out"
                  title={`Sound volume: ${isMuted || volume === 0 ? 'Muted' : `${Math.round(volume)}%`}`}
                />
              }
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="size-4 text-muted-foreground" />
              ) : volume < 50 ? (
                <Volume1 className="size-4 text-foreground" />
              ) : (
                <Volume2 className="size-4 text-foreground" />
              )}
              <span className="sr-only">Sound volume</span>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 p-3 shadow-lg">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Sound Volume</span>
                  <span className="tabular-nums text-muted-foreground">
                    {isMuted || volume === 0 ? 'Muted' : `${Math.round(volume)}%`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleMute()
                    }}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    className="size-6 shrink-0 text-muted-foreground hover:text-foreground active:scale-95 transition-transform"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="size-3.5" />
                    ) : (
                      <Volume2 className="size-3.5" />
                    )}
                  </Button>
                  <div
                    className="flex-1"
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <Slider
                      min={0}
                      max={100}
                      step={1}
                      value={[isMuted ? 0 : volume]}
                      onValueChange={(val) => {
                        const num = Array.isArray(val) ? val[0] : val
                        if (typeof num === 'number' && !isNaN(num)) {
                          onVolumeChange(num)
                        }
                      }}
                      aria-label="Sound volume slider"
                    />
                  </div>
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Save Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={isDirty ? 'default' : 'outline'}
                  size="sm"
                  onClick={onSave}
                  disabled={isSaving || !isDirty}
                  className={cn(
                    'gap-1.5 h-8 text-xs sm:text-sm active:scale-95 transition-all duration-100 ease-out font-medium',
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
              <span>{isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save'}</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs flex items-center gap-1.5">
              <span>Save Annotations</span>
              <kbd className="rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[11px] font-mono font-bold shadow-xs">
                ⌘S
              </kbd>
            </TooltipContent>
          </Tooltip>

          {/* Desktop Download Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onDownload}
                  disabled={isDownloading || pdfLoading}
                  className="hidden md:flex gap-1.5 h-8 active:scale-95 transition-all duration-100 ease-out"
                />
              }
            >
              {isDownloading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              <span>{isDownloading ? 'Baking...' : 'Download PDF'}</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs">
              Download PDF with highlights and drawings
            </TooltipContent>
          </Tooltip>

          {/* Desktop Delete Button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenDeleteConfirm}
                  className="hidden md:flex text-destructive hover:bg-destructive/10 hover:text-destructive size-8 active:scale-95 transition-all duration-100 ease-out"
                />
              }
            >
              <Trash2 className="size-4 text-destructive" />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6} className="text-xs text-destructive">
              Delete Document
            </TooltipContent>
          </Tooltip>

          {/* Mobile Overflow Menu */}
          <div className="flex md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-8 active:scale-95 transition-transform"
                  />
                }
              >
                <MoreVertical className="size-4" />
                <span className="sr-only">More options</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={onDownload}
                  disabled={isDownloading || pdfLoading}
                >
                  <Download className="size-4 mr-2" />
                  <span>Download / Share</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onZoomFitWidth}>
                  <Maximize2 className="size-4 mr-2" />
                  <span>Fit to Width</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onToggleViewMode}>
                  {viewMode === 'continuous' ? (
                    <>
                      <FileText className="size-4 mr-2" />
                      <span>Single Page View</span>
                    </>
                  ) : (
                    <>
                      <ScrollText className="size-4 mr-2" />
                      <span>Continuous View</span>
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsEditingTitle(true)}>
                  <Pencil className="size-4 mr-2" />
                  <span>Rename</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onClearPage}>
                  <RotateCcw className="size-4 mr-2" />
                  <span>Clear Page Markings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onOpenDeleteConfirm}
                  variant="destructive"
                >
                  <Trash2 className="size-4 mr-2 text-destructive" />
                  <span>Delete Document</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
