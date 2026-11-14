'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import { Separator } from '@/src/components/ui/separator'
import { Slider } from '@/src/components/ui/slider'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/src/components/ui/tooltip'
import { cn } from 'cn'
import { soundManager } from '../sound-manager'
import { AnnotatorToolbarProps } from './annotator-toolbar'
import { DesktopToolOptions } from './desktop-tool-options'
import {
  Highlighter,
  PenTool,
  Type,
  Eraser,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ScrollText,
  FileText,
  Hand,
} from 'lucide-react'

interface ToolButtonProps {
  active?: boolean
  onClick?: () => void
  icon: React.ComponentType<{ className?: string }>
  label: string
  shortcut?: string
  disabled?: boolean
  className?: string
  size?: 'sm' | 'icon-xs' | 'default'
  variant?: 'ghost' | 'default' | 'secondary' | 'outline'
  showLabel?: boolean
}

function ToolButton({
  active,
  onClick,
  icon: Icon,
  label,
  shortcut,
  disabled,
  className,
  size = 'sm',
  variant,
  showLabel,
}: ToolButtonProps) {
  const btnVariant = variant ?? (active ? 'default' : 'ghost')
  const shouldShowLabel = showLabel ?? (size !== 'icon-xs')
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant={btnVariant}
            size={size}
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            className={cn(
              'active:scale-95 transition-all duration-100 ease-out select-none',
              active && 'shadow-xs font-semibold ring-1 ring-primary/30',
              className
            )}
          />
        }
      >
        <Icon className="size-4" />
        {shouldShowLabel && label && (
          <span className="hidden 2xl:inline text-xs">{label}</span>
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="text-xs flex items-center gap-1.5">
        <span className="font-medium">{label}</span>
        {shortcut && (
          <kbd className="rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[11px] font-mono font-bold shadow-xs">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  )
}

export function DesktopToolbar({
  currentTool,
  onToolChange,
  highlighterColor,
  onHighlighterColorChange,
  highlighterMode = 'text',
  onHighlighterModeChange,
  penColor,
  onPenColorChange,
  penWidth,
  onPenWidthChange,
  textSize,
  onTextSizeChange,
  textColor,
  onTextColorChange,
  textStyle = 'pill',
  onTextStyleChange,
  currentPage,
  numPages,
  onPageChange,
  viewMode = 'continuous',
  onViewModeChange,
  zoom,
  onZoomChange,
  onZoomFitWidth,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearPage,
  isMuted,
  onToggleMute,
}: AnnotatorToolbarProps) {
  // Snappy local zoom state to avoid blocking thread on every slider tick
  const [sliderZoom, setSliderZoom] = React.useState(Math.round(zoom * 100))
  const isSlidingRef = React.useRef(false)
  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    if (!isSlidingRef.current) {
      setSliderZoom(Math.round(zoom * 100))
    }
  }, [zoom])

  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [])

  const handleSliderChange = (val: number | readonly number[]) => {
    const num = Array.isArray(val) ? val[0] : val
    if (typeof num !== 'number' || isNaN(num)) return
    isSlidingRef.current = true
    setSliderZoom(num)

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = setTimeout(() => {
      onZoomChange(Math.round(num) / 100)
      isSlidingRef.current = false
    }, 85)
  }

  const handleSliderCommit = (val: number | readonly number[]) => {
    const num = Array.isArray(val) ? val[0] : val
    if (typeof num !== 'number' || isNaN(num)) return
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    onZoomChange(Math.round(num) / 100)
    isSlidingRef.current = false
  }

  return (
    <TooltipProvider delay={150}>
      <div className="hidden xl:flex flex-nowrap items-center justify-center gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur-md overflow-x-auto">
        {/* Primary Tools */}
        <div className="flex items-center gap-1 shrink-0">
          <ToolButton
            active={currentTool === 'select'}
            onClick={() => {
              onToolChange('select')
              soundManager.unlockAudio()
            }}
            icon={Hand}
            label="Pan"
            shortcut="V"
            className="gap-1.5"
          />
          <ToolButton
            active={currentTool === 'highlighter'}
            onClick={() => {
              onToolChange('highlighter')
              soundManager.unlockAudio()
            }}
            icon={Highlighter}
            label="Highlighter"
            shortcut="H"
            className="gap-1.5"
          />
          <ToolButton
            active={currentTool === 'pen'}
            onClick={() => {
              onToolChange('pen')
              soundManager.unlockAudio()
            }}
            icon={PenTool}
            label="Pen"
            shortcut="P"
            className="gap-1.5"
          />
          <ToolButton
            active={currentTool === 'text'}
            onClick={() => {
              onToolChange('text')
              soundManager.unlockAudio()
            }}
            icon={Type}
            label="Text"
            shortcut="T"
            className="gap-1.5"
          />
          <ToolButton
            active={currentTool === 'eraser'}
            onClick={() => {
              onToolChange('eraser')
              soundManager.unlockAudio()
            }}
            icon={Eraser}
            label="Eraser"
            shortcut="E"
            className="gap-1.5"
          />
        </div>

        <Separator orientation="vertical" className="h-6 shrink-0" />

        <div className="shrink-0">
          <DesktopToolOptions
            currentTool={currentTool}
            highlighterColor={highlighterColor}
            onHighlighterColorChange={onHighlighterColorChange}
            highlighterMode={highlighterMode}
            onHighlighterModeChange={onHighlighterModeChange}
            penColor={penColor}
            onPenColorChange={onPenColorChange}
            penWidth={penWidth}
            onPenWidthChange={onPenWidthChange}
            textSize={textSize}
            onTextSizeChange={onTextSizeChange}
            textColor={textColor}
            onTextColorChange={onTextColorChange}
            textStyle={textStyle}
            onTextStyleChange={onTextStyleChange}
          />
        </div>

        <Separator orientation="vertical" className="h-6 shrink-0" />

        {/* Undo, Redo, Clear */}
        <div className="flex items-center gap-1 shrink-0">
          <ToolButton
            onClick={onUndo}
            disabled={!canUndo}
            icon={Undo2}
            label="Undo"
            shortcut="⌘Z"
            size="icon-xs"
          />
          <ToolButton
            onClick={onRedo}
            disabled={!canRedo}
            icon={Redo2}
            label="Redo"
            shortcut="⌘⇧Z"
            size="icon-xs"
          />
          <ToolButton
            onClick={onClearPage}
            icon={RotateCcw}
            label="Clear Page"
            size="icon-xs"
            className="text-muted-foreground hover:text-destructive"
          />
        </div>

        <Separator orientation="vertical" className="h-6 shrink-0" />

        {/* Pagination & View Mode Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <ToolButton
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            icon={ChevronLeft}
            label="Previous Page"
            size="icon-xs"
          />
          <span className="px-1 text-xs font-semibold text-muted-foreground select-none tabular-nums">
            {currentPage} / {numPages || 1}
          </span>
          <ToolButton
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= numPages}
            icon={ChevronRight}
            label="Next Page"
            size="icon-xs"
          />

          {onViewModeChange && (
            <>
              <Separator orientation="vertical" className="h-4 mx-1" />
              <div
                className="flex items-center rounded-lg border bg-muted/40 p-0.5 gap-0.5"
                title="Switch View Mode"
              >
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant={viewMode === 'single' ? 'secondary' : 'ghost'}
                        size="icon-xs"
                        onClick={() => onViewModeChange('single')}
                        className={cn(
                          'active:scale-95 transition-all duration-100 ease-out',
                          viewMode === 'single'
                            ? 'bg-background shadow-xs text-primary font-semibold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      />
                    }
                  >
                    <FileText className="size-3.5" />
                    <span className="sr-only">Single Page</span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                    Single Page View
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant={viewMode === 'continuous' ? 'secondary' : 'ghost'}
                        size="icon-xs"
                        onClick={() => onViewModeChange('continuous')}
                        className={cn(
                          'active:scale-95 transition-all duration-100 ease-out',
                          viewMode === 'continuous'
                            ? 'bg-background shadow-xs text-primary font-semibold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      />
                    }
                  >
                    <ScrollText className="size-3.5" />
                    <span className="sr-only">Continuous Scroll</span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                    Continuous Scroll View
                  </TooltipContent>
                </Tooltip>
              </div>
            </>
          )}
        </div>

        <Separator orientation="vertical" className="h-6 shrink-0" />

        {/* Zoom Controls with instant 60fps local tracking */}
        <div className="flex items-center gap-1.5 shrink-0">
          <ToolButton
            onClick={() => onZoomChange(Math.max(0.5, Math.round((zoom - 0.2) * 100) / 100))}
            disabled={zoom <= 0.5}
            icon={ZoomOut}
            label="Zoom Out (-20%)"
            size="icon-xs"
          />

          <div
            className="w-24 lg:w-28 shrink-0 flex items-center px-1"
            title={`Zoom: ${sliderZoom}%`}
          >
            <Slider
              min={50}
              max={300}
              step={5}
              value={[sliderZoom]}
              onValueChange={handleSliderChange}
              onValueCommitted={handleSliderCommit}
              aria-label="Zoom level"
            />
          </div>

          <ToolButton
            onClick={() => onZoomChange(Math.min(3.0, Math.round((zoom + 0.2) * 100) / 100))}
            disabled={zoom >= 3.0}
            icon={ZoomIn}
            label="Zoom In (+20%)"
            size="icon-xs"
          />

          <span className="w-11 text-center text-xs font-semibold tabular-nums text-muted-foreground select-none">
            {sliderZoom}%
          </span>

          {onZoomFitWidth && (
            <ToolButton
              onClick={onZoomFitWidth}
              icon={Maximize2}
              label="Fit to Width"
              size="icon-xs"
              className="hover:text-primary"
            />
          )}

          {onToggleMute && (
            <>
              <Separator orientation="vertical" className="h-4 mx-0.5" />
              <ToolButton
                onClick={onToggleMute}
                icon={isMuted ? VolumeX : Volume2}
                label={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                size="icon-xs"
                variant={isMuted ? 'ghost' : 'outline'}
                className={!isMuted ? 'text-primary' : 'text-muted-foreground'}
              />
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}
