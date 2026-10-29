'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import { Separator } from '@/src/components/ui/separator'
import { Slider } from '@/src/components/ui/slider'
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
  return (
    <div className="hidden md:flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur-md">
      {/* Primary Tools */}
      <div className="flex items-center gap-1">
        <Button
          variant={currentTool === 'select' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('select')}
          className="gap-1.5"
          title="Pan & Scroll mode (touch navigation without drawing)"
        >
          <Hand className="size-4" />
          <span className="hidden lg:inline text-xs">Pan</span>
        </Button>
        <Button
          variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('highlighter')}
          className="gap-1.5"
          title="Highlighter (plays Minecraft sound)"
        >
          <Highlighter className="size-4" />
          <span className="hidden lg:inline text-xs">Highlighter</span>
        </Button>
        <Button
          variant={currentTool === 'pen' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('pen')}
          className="gap-1.5"
          title="Pen Tool (Sand sound - custom color)"
        >
          <PenTool className="size-4" />
          <span className="hidden lg:inline text-xs">Pen</span>
        </Button>
        <Button
          variant={currentTool === 'text' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('text')}
          className="gap-1.5"
          title="Text Note Tool"
        >
          <Type className="size-4" />
          <span className="hidden lg:inline text-xs">Text</span>
        </Button>
        <Button
          variant={currentTool === 'eraser' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('eraser')}
          className="gap-1.5"
          title="Eraser"
        >
          <Eraser className="size-4" />
          <span className="hidden lg:inline text-xs">Eraser</span>
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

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
      />

      <Separator orientation="vertical" className="h-6" />

      {/* Undo, Redo, Clear */}
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-xs" onClick={onUndo} disabled={!canUndo} title="Undo">
          <Undo2 className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-xs" onClick={onRedo} disabled={!canRedo} title="Redo">
          <Redo2 className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onClearPage}
          title="Clear page annotations"
          className="text-muted-foreground hover:text-destructive"
        >
          <RotateCcw className="size-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Pagination & View Mode Controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          title="Previous Page"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="px-1 text-xs font-medium text-muted-foreground select-none tabular-nums">
          {currentPage} / {numPages || 1}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={currentPage >= numPages}
          onClick={() => onPageChange(currentPage + 1)}
          title="Next Page"
        >
          <ChevronRight className="size-4" />
        </Button>

        {onViewModeChange && (
          <>
            <Separator orientation="vertical" className="h-4 mx-1" />
            <div
              className="flex items-center rounded-lg border bg-muted/30 p-0.5 gap-0.5"
              title="Switch View Mode"
            >
              <Button
                variant={viewMode === 'single' ? 'secondary' : 'ghost'}
                size="icon-xs"
                onClick={() => onViewModeChange('single')}
                title="Single Page View"
                className={
                  viewMode === 'single'
                    ? 'bg-background shadow-xs text-primary'
                    : 'text-muted-foreground'
                }
              >
                <FileText className="size-3.5" />
                <span className="sr-only">Single Page</span>
              </Button>
              <Button
                variant={viewMode === 'continuous' ? 'secondary' : 'ghost'}
                size="icon-xs"
                onClick={() => onViewModeChange('continuous')}
                title="Continuous Scroll View"
                className={
                  viewMode === 'continuous'
                    ? 'bg-background shadow-xs text-primary'
                    : 'text-muted-foreground'
                }
              >
                <ScrollText className="size-3.5" />
                <span className="sr-only">Continuous Scroll</span>
              </Button>
            </div>
          </>
        )}
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Zoom and Sound Controls */}
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={zoom <= 0.5}
          onClick={() => onZoomChange(Math.max(0.5, Math.round((zoom - 0.2) * 100) / 100))}
          title="Zoom Out (-20%)"
        >
          <ZoomOut className="size-4" />
        </Button>

        <div
          className="w-24 lg:w-28 shrink-0 flex items-center px-1"
          title={`Zoom: ${Math.round(zoom * 100)}%`}
        >
          <Slider
            min={50}
            max={300}
            step={5}
            value={[Math.round(zoom * 100)]}
            onValueChange={(val) => {
              const num = Array.isArray(val) ? val[0] : val
              if (typeof num === 'number' && !isNaN(num)) {
                onZoomChange(Math.round(num) / 100)
              }
            }}
            aria-label="Zoom level"
          />
        </div>

        <Button
          variant="ghost"
          size="icon-xs"
          disabled={zoom >= 3.0}
          onClick={() => onZoomChange(Math.min(3.0, Math.round((zoom + 0.2) * 100) / 100))}
          title="Zoom In (+20%)"
        >
          <ZoomIn className="size-4" />
        </Button>

        <span className="w-10 text-center text-xs font-semibold tabular-nums text-muted-foreground select-none">
          {Math.round(zoom * 100)}%
        </span>

        {onZoomFitWidth && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onZoomFitWidth}
            title="Fit to Full Width"
            className="hover:text-primary"
          >
            <Maximize2 className="size-4" />
            <span className="sr-only">Fit to Full Width</span>
          </Button>
        )}

        <Separator orientation="vertical" className="h-4 mx-0.5" />

        <Button
          variant={isMuted ? 'ghost' : 'outline'}
          size="icon-xs"
          onClick={onToggleMute}
          title={isMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          className={!isMuted ? 'text-primary' : 'text-muted-foreground'}
        >
          {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </Button>
      </div>
    </div>
  )
}
