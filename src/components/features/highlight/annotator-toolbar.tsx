'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { Button } from '@/src/components/ui/button'
import { Separator } from '@/src/components/ui/separator'
import { Slider } from '@/src/components/ui/slider'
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
} from 'lucide-react'

interface AnnotatorToolbarProps {
  currentTool: ToolType
  onToolChange: (tool: ToolType) => void

  // Highlighter settings
  highlighterColor: HighlighterColor
  onHighlighterColorChange: (color: HighlighterColor) => void

  // Pen settings
  penColor: string
  onPenColorChange: (color: string) => void
  penWidth: number
  onPenWidthChange: (width: number) => void

  // Text settings
  textSize: number
  onTextSizeChange: (size: number) => void
  textColor: string
  onTextColorChange: (color: string) => void

  // Pagination & View Mode
  currentPage: number
  numPages: number
  onPageChange: (page: number) => void
  viewMode?: 'single' | 'continuous'
  onViewModeChange?: (mode: 'single' | 'continuous') => void

  // Zoom
  zoom: number
  onZoomChange: (zoom: number) => void
  onZoomFitWidth?: () => void

  // History & Actions
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onClearPage: () => void

  // Audio
  isMuted: boolean
  onToggleMute: () => void
}

const PEN_PRESET_COLORS = [
  '#000000', // Black
  '#2563eb', // Blue
  '#dc2626', // Red
  '#16a34a', // Green
  '#9333ea', // Purple
  '#ea580c', // Orange
]

export function AnnotatorToolbar({
  currentTool,
  onToolChange,
  highlighterColor,
  onHighlighterColorChange,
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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur-md">
      {/* Primary Tools */}
      <div className="flex items-center gap-1">
        {/* Highlighter Tool */}
        <Button
          variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('highlighter')}
          className="gap-1.5"
          title="Highlighter (plays Minecraft sound)"
        >
          <Highlighter className="size-4" />
          <span className="hidden sm:inline text-xs">Highlighter</span>
        </Button>

        {/* Pen Tool */}
        <Button
          variant={currentTool === 'pen' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('pen')}
          className="gap-1.5"
          title="Pen Tool (Sand sound - custom color)"
        >
          <PenTool className="size-4" />
          <span className="hidden sm:inline text-xs">Pen</span>
        </Button>

        {/* Text Tool */}
        <Button
          variant={currentTool === 'text' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('text')}
          className="gap-1.5"
          title="Text Note Tool"
        >
          <Type className="size-4" />
          <span className="hidden sm:inline text-xs">Text</span>
        </Button>

        {/* Eraser Tool */}
        <Button
          variant={currentTool === 'eraser' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onToolChange('eraser')}
          className="gap-1.5"
          title="Eraser"
        >
          <Eraser className="size-4" />
          <span className="hidden sm:inline text-xs">Eraser</span>
        </Button>
      </div>

      <Separator orientation="vertical" className="hidden h-6 md:block" />

      {/* Tool-specific Options & Color Palette */}
      <div className="flex items-center gap-2">
        {currentTool === 'highlighter' && (
          <div className="flex items-center gap-1.5 bg-muted/50 rounded-lg p-1">
            {(Object.keys(HIGHLIGHTER_SOUND_MAP) as HighlighterColor[]).map((colorKey) => {
              const item = HIGHLIGHTER_SOUND_MAP[colorKey]
              const isSelected = highlighterColor === colorKey
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => onHighlighterColorChange(colorKey)}
                  title={`${item.name} sound`}
                  className={`relative flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                    isSelected ? 'ring-2 ring-primary ring-offset-1' : 'opacity-85'
                  }`}
                  style={{ backgroundColor: item.hex }}
                >
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-black/60" />
                  )}
                </button>
              )
            })}
          </div>
        )}

        {currentTool === 'pen' && (
          <div className="flex items-center gap-1.5 bg-muted/50 rounded-lg p-1">
            {PEN_PRESET_COLORS.map((c) => {
              const isSelected = penColor.toLowerCase() === c.toLowerCase()
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onPenColorChange(c)}
                  className={`flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                    isSelected ? 'ring-2 ring-primary ring-offset-1' : 'opacity-85'
                  }`}
                  style={{ backgroundColor: c }}
                  title={`Color: ${c}`}
                >
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-white shadow-xs" />
                  )}
                </button>
              )
            })}

            {/* Custom Color Input */}
            <label className="relative flex size-6 cursor-pointer items-center justify-center rounded-full border border-border overflow-hidden" title="Custom color picker">
              <input
                type="color"
                value={penColor}
                onChange={(e) => onPenColorChange(e.target.value)}
                className="absolute inset-0 size-8 -translate-x-1 -translate-y-1 cursor-pointer opacity-0"
              />
              <span
                className="size-full"
                style={{ backgroundColor: penColor }}
              />
            </label>

            <Separator orientation="vertical" className="h-4 mx-1" />

            {/* Pen Width */}
            <div className="flex items-center gap-1">
              {[2, 4, 8].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onPenWidthChange(w)}
                  className={`flex size-6 items-center justify-center rounded text-[10px] font-semibold ${
                    penWidth === w ? 'bg-background shadow-xs text-foreground' : 'text-muted-foreground'
                  }`}
                  title={`${w}px pen`}
                >
                  {w === 2 ? 'Thin' : w === 4 ? 'Med' : 'Thick'}
                </button>
              ))}
            </div>
          </div>
        )}

        {currentTool === 'text' && (
          <div className="flex items-center gap-1.5 bg-muted/50 rounded-lg p-1">
            {/* Font Size Selector */}
            {[14, 18, 24].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onTextSizeChange(sz)}
                className={`flex size-6 items-center justify-center rounded text-[10px] font-semibold ${
                  textSize === sz ? 'bg-background shadow-xs text-foreground' : 'text-muted-foreground'
                }`}
                title={`${sz}px font size`}
              >
                {sz}px
              </button>
            ))}

            <Separator orientation="vertical" className="h-4 mx-1" />

            {/* Text Color Picker */}
            {['#000000', '#dc2626', '#2563eb'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onTextColorChange(c)}
                className={`flex size-5 items-center justify-center rounded-full ${
                  textColor === c ? 'ring-2 ring-primary ring-offset-1' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        )}
      </div>

      <Separator orientation="vertical" className="hidden h-6 md:block" />

      {/* Undo, Redo, Clear */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
        >
          <Undo2 className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
        >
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

      <Separator orientation="vertical" className="hidden h-6 md:block" />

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
            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5 gap-0.5" title="Switch View Mode">
              <Button
                variant={viewMode === 'single' ? 'secondary' : 'ghost'}
                size="icon-xs"
                onClick={() => onViewModeChange('single')}
                title="Single Page View"
                className={viewMode === 'single' ? 'bg-background shadow-xs text-primary' : 'text-muted-foreground'}
              >
                <FileText className="size-3.5" />
                <span className="sr-only">Single Page</span>
              </Button>
              <Button
                variant={viewMode === 'continuous' ? 'secondary' : 'ghost'}
                size="icon-xs"
                onClick={() => onViewModeChange('continuous')}
                title="Continuous Scroll View"
                className={viewMode === 'continuous' ? 'bg-background shadow-xs text-primary' : 'text-muted-foreground'}
              >
                <ScrollText className="size-3.5" />
                <span className="sr-only">Continuous Scroll</span>
              </Button>
            </div>
          </>
        )}
      </div>

      <Separator orientation="vertical" className="hidden h-6 md:block" />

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

        {/* Zoom Slider (50% to 300%) */}
        <div className="w-24 sm:w-32 shrink-0 flex items-center px-1" title={`Zoom: ${Math.round(zoom * 100)}%`}>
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

        <span className="w-11 text-center text-xs font-semibold tabular-nums text-muted-foreground select-none">
          {Math.round(zoom * 100)}%
        </span>

        {/* Full Width / Fit to Width Button */}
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

        {/* Audio Toggle */}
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

