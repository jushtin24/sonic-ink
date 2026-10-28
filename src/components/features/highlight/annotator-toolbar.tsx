'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HighlighterMode,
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
  Hand,
  TextCursor,
  PencilLine,
} from 'lucide-react'

interface AnnotatorToolbarProps {
  currentTool: ToolType
  onToolChange: (tool: ToolType) => void

  // Highlighter settings
  highlighterColor: HighlighterColor
  onHighlighterColorChange: (color: HighlighterColor) => void
  highlighterMode?: HighlighterMode
  onHighlighterModeChange?: (mode: HighlighterMode) => void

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
  // Mobile sub-bar toggle to allow collapsing if user wants maximum screen area
  const [showMobileOptions, setShowMobileOptions] = React.useState(true)
  const [prevTool, setPrevTool] = React.useState(currentTool)

  // Auto-show options when a relevant tool is selected on mobile
  if (prevTool !== currentTool) {
    setPrevTool(currentTool)
    if (currentTool === 'highlighter' || currentTool === 'pen' || currentTool === 'text') {
      setShowMobileOptions(true)
    }
  }

  return (
    <>
      {/* =========================================================================
          DESKTOP TOOLBAR (md and up)
         ========================================================================= */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur-md">
        {/* Primary Tools */}
        <div className="flex items-center gap-1">
          {/* Pan / Hand Tool */}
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

          {/* Highlighter Tool */}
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

          {/* Pen Tool */}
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

          {/* Text Tool */}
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

          {/* Eraser Tool */}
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

        {/* Tool-specific Options & Color Palette */}
        <div className="flex items-center gap-2">
          {currentTool === 'select' && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-2 py-1 bg-muted/40 rounded-lg">
              <Hand className="size-3.5 text-primary" />
              <span>Scroll, pan, and read freely</span>
            </div>
          )}

          {currentTool === 'highlighter' && (
            <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-1">
              {/* Mode Toggle: Text Snap vs Freehand */}
              {onHighlighterModeChange && (
                <div className="flex items-center rounded-md bg-background/80 p-0.5 border shadow-2xs text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => onHighlighterModeChange('text')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                      highlighterMode === 'text'
                        ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="Snap directly to words and text lines"
                  >
                    <TextCursor className="size-3" />
                    Snap Text
                  </button>
                  <button
                    type="button"
                    onClick={() => onHighlighterModeChange('freehand')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                      highlighterMode === 'freehand'
                        ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="Freehand marker swipe across page"
                  >
                    <PencilLine className="size-3" />
                    Freehand
                  </button>
                </div>
              )}

              {/* Color Swatches */}
              <div className="flex items-center gap-1.5">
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
              <label
                className="relative flex size-6 cursor-pointer items-center justify-center rounded-full border border-border overflow-hidden"
                title="Custom color picker"
              >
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

          {currentTool === 'eraser' && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-2 py-1 bg-muted/40 rounded-lg">
              <Eraser className="size-3.5 text-primary" />
              <span>Click or drag to remove strokes and notes</span>
            </div>
          )}
        </div>

        <Separator orientation="vertical" className="h-6" />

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

          {/* Zoom Slider (50% to 300%) */}
          <div className="w-24 lg:w-28 shrink-0 flex items-center px-1" title={`Zoom: ${Math.round(zoom * 100)}%`}>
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

      {/* =========================================================================
          MOBILE FLOATING BOTTOM DOCK & SUB-TOOLBAR (< md)
         ========================================================================= */}
      <div className="flex md:hidden fixed bottom-3 inset-x-2 z-40 flex-col items-center gap-1.5 pointer-events-none">
        {/* Tool-specific Floating Options Pill (if active tool has configurable options) */}
        {showMobileOptions && (
          <div className="pointer-events-auto flex items-center gap-2 max-w-full overflow-x-auto rounded-full border bg-background/95 px-3 py-1.5 shadow-lg backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-2">
            {currentTool === 'highlighter' && (
              <div className="flex items-center gap-2">
                {/* Mode toggle */}
                {onHighlighterModeChange && (
                  <div className="flex items-center rounded-full bg-muted/60 p-0.5 border text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => onHighlighterModeChange('text')}
                      className={`px-2 py-0.5 rounded-full transition-colors ${
                        highlighterMode === 'text'
                          ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                          : 'text-muted-foreground'
                      }`}
                    >
                      Snap Text
                    </button>
                    <button
                      type="button"
                      onClick={() => onHighlighterModeChange('freehand')}
                      className={`px-2 py-0.5 rounded-full transition-colors ${
                        highlighterMode === 'freehand'
                          ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                          : 'text-muted-foreground'
                      }`}
                    >
                      Freehand
                    </button>
                  </div>
                )}

                <Separator orientation="vertical" className="h-4" />

                {/* Color swatches */}
                <div className="flex items-center gap-2">
                  {(Object.keys(HIGHLIGHTER_SOUND_MAP) as HighlighterColor[]).map((colorKey) => {
                    const item = HIGHLIGHTER_SOUND_MAP[colorKey]
                    const isSelected = highlighterColor === colorKey
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => onHighlighterColorChange(colorKey)}
                        className={`relative flex size-7 items-center justify-center rounded-full transition-transform active:scale-95 ${
                          isSelected ? 'ring-2 ring-primary ring-offset-1' : 'opacity-85'
                        }`}
                        style={{ backgroundColor: item.hex }}
                        title={item.name}
                      >
                        {isSelected && <span className="size-2 rounded-full bg-black/60" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {currentTool === 'pen' && (
              <div className="flex items-center gap-2">
                {/* Color dots */}
                <div className="flex items-center gap-1.5">
                  {PEN_PRESET_COLORS.slice(0, 5).map((c) => {
                    const isSelected = penColor.toLowerCase() === c.toLowerCase()
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onPenColorChange(c)}
                        className={`flex size-7 items-center justify-center rounded-full transition-transform active:scale-95 ${
                          isSelected ? 'ring-2 ring-primary ring-offset-1' : 'opacity-85'
                        }`}
                        style={{ backgroundColor: c }}
                      >
                        {isSelected && <span className="size-2 rounded-full bg-white shadow-xs" />}
                      </button>
                    )
                  })}
                </div>

                <Separator orientation="vertical" className="h-4" />

                {/* Thickness */}
                <div className="flex items-center gap-1">
                  {[2, 4, 8].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onPenWidthChange(w)}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold border ${
                        penWidth === w ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-muted/40 text-muted-foreground'
                      }`}
                    >
                      {w === 2 ? 'S' : w === 4 ? 'M' : 'L'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentTool === 'text' && (
              <div className="flex items-center gap-2">
                {/* Font Sizes */}
                <div className="flex items-center gap-1">
                  {[14, 18, 24].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onTextSizeChange(sz)}
                      className={`flex h-7 px-2 items-center justify-center rounded-full text-[11px] font-semibold border ${
                        textSize === sz ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-muted/40 text-muted-foreground'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>

                <Separator orientation="vertical" className="h-4" />

                {/* Colors */}
                <div className="flex items-center gap-1.5">
                  {['#000000', '#dc2626', '#2563eb'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onTextColorChange(c)}
                      className={`flex size-6 items-center justify-center rounded-full ${
                        textColor === c ? 'ring-2 ring-primary ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            )}

            {currentTool === 'select' && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                <span>Pan mode: Swipe to scroll</span>
                <Separator orientation="vertical" className="h-3.5" />
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={onZoomFitWidth}
                  className="h-6 px-1.5 text-[11px]"
                >
                  <Maximize2 className="size-3 mr-1" /> Fit Width
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Primary Bottom Floating Bar */}
        <div className="pointer-events-auto flex items-center justify-between w-full max-w-sm rounded-2xl border bg-background/95 p-1.5 px-2 shadow-2xl backdrop-blur-md">
          {/* Pan Tool */}
          <Button
            variant={currentTool === 'select' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => onToolChange('select')}
            className="size-9 rounded-xl"
            title="Pan / Scroll Mode"
          >
            <Hand className="size-4" />
          </Button>

          {/* Highlighter */}
          <Button
            variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => onToolChange('highlighter')}
            className="size-9 rounded-xl"
            title="Highlighter"
          >
            <Highlighter className="size-4" />
          </Button>

          {/* Pen */}
          <Button
            variant={currentTool === 'pen' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => onToolChange('pen')}
            className="size-9 rounded-xl"
            title="Pen Tool"
          >
            <PenTool className="size-4" />
          </Button>

          {/* Text */}
          <Button
            variant={currentTool === 'text' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => onToolChange('text')}
            className="size-9 rounded-xl"
            title="Text Note"
          >
            <Type className="size-4" />
          </Button>

          {/* Eraser */}
          <Button
            variant={currentTool === 'eraser' ? 'default' : 'ghost'}
            size="icon"
            onClick={() => onToolChange('eraser')}
            className="size-9 rounded-xl"
            title="Eraser"
          >
            <Eraser className="size-4" />
          </Button>

          <Separator orientation="vertical" className="h-5 mx-0.5" />

          {/* Undo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onUndo}
            disabled={!canUndo}
            className="size-8 rounded-lg"
            title="Undo"
          >
            <Undo2 className="size-4" />
          </Button>

          {/* Redo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onRedo}
            disabled={!canRedo}
            className="size-8 rounded-lg"
            title="Redo"
          >
            <Redo2 className="size-4" />
          </Button>

          <Separator orientation="vertical" className="h-5 mx-0.5" />

          {/* Compact Page Navigation */}
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="size-7 rounded"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="text-[11px] font-semibold tabular-nums text-muted-foreground select-none px-0.5">
              {currentPage}/{numPages || 1}
            </span>
            <Button
              variant="ghost"
              size="icon"
              disabled={currentPage >= numPages}
              onClick={() => onPageChange(currentPage + 1)}
              className="size-7 rounded"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>

          <Separator orientation="vertical" className="h-5 mx-0.5" />

          {/* Audio Mute Toggle */}
          <Button
            variant={isMuted ? 'ghost' : 'outline'}
            size="icon"
            onClick={onToggleMute}
            className={`size-8 rounded-lg ${!isMuted ? 'text-primary' : 'text-muted-foreground'}`}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
          </Button>
        </div>
      </div>
    </>
  )
}
