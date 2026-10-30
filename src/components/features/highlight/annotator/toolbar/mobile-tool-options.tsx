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
import { PEN_PRESET_COLORS } from '../annotator-utils'
import { Maximize2 } from 'lucide-react'

interface MobileToolOptionsProps {
  currentTool: ToolType
  highlighterColor: HighlighterColor
  onHighlighterColorChange: (color: HighlighterColor) => void
  highlighterMode: HighlighterMode
  onHighlighterModeChange?: (mode: HighlighterMode) => void
  penColor: string
  onPenColorChange: (color: string) => void
  penWidth: number
  onPenWidthChange: (width: number) => void
  textSize: number
  onTextSizeChange: (size: number) => void
  textColor: string
  onTextColorChange: (color: string) => void
  onZoomFitWidth?: () => void
}

export function MobileToolOptions({
  currentTool,
  highlighterColor,
  onHighlighterColorChange,
  highlighterMode,
  onHighlighterModeChange,
  penColor,
  onPenColorChange,
  penWidth,
  onPenWidthChange,
  textSize,
  onTextSizeChange,
  textColor,
  onTextColorChange,
  onZoomFitWidth,
}: MobileToolOptionsProps) {
  if (currentTool === 'eraser') return null

  return (
    <div
      className="flex items-center gap-2 max-w-full overflow-x-auto rounded-full border bg-background/95 px-3 py-1.5 shadow-xs backdrop-blur-md transition-all animate-in fade-in"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {currentTool === 'highlighter' && (
        <div className="flex items-center gap-2">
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

          <div className="flex items-center gap-1">
            {[2, 4, 8].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onPenWidthChange(w)}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold border ${
                  penWidth === w
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted/40 text-muted-foreground'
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
          <div className="flex items-center gap-1">
            {[14, 18, 24].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onTextSizeChange(sz)}
                className={`flex h-7 px-2 items-center justify-center rounded-full text-[11px] font-semibold border ${
                  textSize === sz
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted/40 text-muted-foreground'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>

          <Separator orientation="vertical" className="h-4" />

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
  )
}

