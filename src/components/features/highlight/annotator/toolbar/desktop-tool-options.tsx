'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HighlighterMode,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { Separator } from '@/src/components/ui/separator'
import { PEN_PRESET_COLORS } from '../annotator-utils'
import { Hand, Eraser, TextCursor, PencilLine } from 'lucide-react'

interface DesktopToolOptionsProps {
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
}

export function DesktopToolOptions({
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
}: DesktopToolOptionsProps) {
  return (
    <div className="flex items-center gap-2 shrink-0 flex-nowrap">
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
            {(Object.keys(HIGHLIGHTER_SOUND_MAP) as HighlighterColor[]).map(
              (colorKey) => {
                const item = HIGHLIGHTER_SOUND_MAP[colorKey]
                const isSelected = highlighterColor === colorKey
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => onHighlighterColorChange(colorKey)}
                    title={`${item.name} sound`}
                    className={`relative flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                      isSelected
                        ? 'ring-2 ring-primary ring-offset-1'
                        : 'opacity-85'
                    }`}
                    style={{ backgroundColor: item.hex }}
                  >
                    {isSelected && (
                      <span className="size-1.5 rounded-full bg-black/60" />
                    )}
                  </button>
                )
              }
            )}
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
                  isSelected
                    ? 'ring-2 ring-primary ring-offset-1'
                    : 'opacity-85'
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
            <span className="size-full" style={{ backgroundColor: penColor }} />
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
                  penWidth === w
                    ? 'bg-background shadow-xs text-foreground'
                    : 'text-muted-foreground'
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
                textSize === sz
                  ? 'bg-background shadow-xs text-foreground'
                  : 'text-muted-foreground'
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
  )
}

