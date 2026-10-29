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
  Volume2,
  VolumeX,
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
  isMuted,
  onToggleMute,
}: AnnotatorToolbarProps) {
  const [showMobileOptions, setShowMobileOptions] = React.useState(true)
  const [prevTool, setPrevTool] = React.useState(currentTool)

  // Auto-show options when a relevant tool is selected on mobile
  if (prevTool !== currentTool) {
    setPrevTool(currentTool)
    if (
      currentTool === 'highlighter' ||
      currentTool === 'pen' ||
      currentTool === 'text'
    ) {
      setShowMobileOptions(true)
    }
  }

  return (
    <div className="flex md:hidden fixed bottom-3 inset-x-2 z-40 flex-col items-center gap-1.5 pointer-events-none">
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

      {/* Primary Bottom Floating Bar */}
      <div className="pointer-events-auto flex items-center justify-between w-full max-w-sm rounded-2xl border bg-background/95 p-1.5 px-2 shadow-2xl backdrop-blur-md">
        <Button
          variant={currentTool === 'select' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('select')}
          className="size-9 rounded-xl"
          title="Pan / Scroll Mode"
        >
          <Hand className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('highlighter')}
          className="size-9 rounded-xl"
          title="Highlighter"
        >
          <Highlighter className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'pen' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('pen')}
          className="size-9 rounded-xl"
          title="Pen Tool"
        >
          <PenTool className="size-4" />
        </Button>

        <Button
          variant={currentTool === 'text' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => onToolChange('text')}
          className="size-9 rounded-xl"
          title="Text Note"
        >
          <Type className="size-4" />
        </Button>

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

        <Button
          variant={isMuted ? 'ghost' : 'outline'}
          size="icon"
          onClick={onToggleMute}
          className={`size-8 rounded-lg ${
            !isMuted ? 'text-primary' : 'text-muted-foreground'
          }`}
          title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
        >
          {isMuted ? (
            <VolumeX className="size-3.5" />
          ) : (
            <Volume2 className="size-3.5" />
          )}
        </Button>
      </div>
    </div>
  )
}
