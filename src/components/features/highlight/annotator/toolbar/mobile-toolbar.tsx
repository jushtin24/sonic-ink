'use client'

import * as React from 'react'
import { Button } from '@/src/components/ui/button'
import { Separator } from '@/src/components/ui/separator'
import { AnnotatorToolbarProps } from './annotator-toolbar'
import { MobileToolOptions } from './mobile-tool-options'
import {
  Highlighter,
  PenTool,
  Type,
  Eraser,
  Undo2,
  Redo2,
  ChevronLeft,
  ChevronRight,
  Hand,
} from 'lucide-react'

export function MobileToolbar({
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
  onZoomFitWidth,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: AnnotatorToolbarProps) {
  const [showMobileOptions, setShowMobileOptions] = React.useState(true)
  const [prevTool, setPrevTool] = React.useState(currentTool)

  // Auto-show options when a relevant tool is selected on mobile
  if (prevTool !== currentTool) {
    setPrevTool(currentTool)
    if (
      currentTool === 'highlighter' ||
      currentTool === 'pen' ||
      currentTool === 'text' ||
      currentTool === 'select'
    ) {
      setShowMobileOptions(true)
    } else {
      setShowMobileOptions(false)
    }
  }

  return (
    <div
      className="flex xl:hidden w-full shrink-0 flex-col items-center gap-1.5 border-t bg-background/95 p-2 shadow-sm backdrop-blur-md pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {showMobileOptions && (
        <MobileToolOptions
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
          onZoomFitWidth={onZoomFitWidth}
        />
      )}

      {/* Primary Docked Bottom Bar (Horizontally scrollable for small screens) */}
      <div className="flex items-center justify-start xs:justify-between w-full max-w-md overflow-x-auto gap-1 xs:gap-1.5 rounded-xl border bg-card p-1.5 px-2 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Button
          variant={currentTool === 'select' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('select')}
          className="size-9 rounded-xl shrink-0"
          title="Pan / Scroll Mode"
        >
          <Hand className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('highlighter')}
          className="size-9 rounded-xl shrink-0"
          title="Highlighter"
        >
          <Highlighter className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'pen' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('pen')}
          className="size-9 rounded-xl shrink-0"
          title="Pen Tool"
        >
          <PenTool className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'text' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('text')}
          className="size-9 rounded-xl shrink-0"
          title="Text Note"
        >
          <Type className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'eraser' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('eraser')}
          className="size-9 rounded-xl shrink-0"
          title="Eraser"
        >
          <Eraser className="size-4" />
        </Button>

        <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

        <Button
          variant="ghost"
          size="icon"
          onClick={onUndo}
          disabled={!canUndo}
          className="size-8 rounded-lg shrink-0"
          title="Undo"
        >
          <Undo2 className="size-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onRedo}
          disabled={!canRedo}
          className="size-8 rounded-lg shrink-0"
          title="Redo"
        >
          <Redo2 className="size-4" />
        </Button>

        <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

        <div className="flex items-center gap-0.5 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="size-7 rounded shrink-0"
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
            className="size-7 rounded shrink-0"
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
