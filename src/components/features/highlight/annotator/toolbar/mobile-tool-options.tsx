'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HighlighterMode,
  TextNoteStyle,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { Button } from '@/src/components/ui/button'
import { Separator } from '@/src/components/ui/separator'
import {
  ColorPicker,
  ColorPickerTrigger,
  ColorPickerContent,
  ColorPickerSwatch,
} from '@/src/components/reui/color-picker'
import { PEN_PRESET_COLORS, TEXT_PRESET_COLORS } from '../annotator-utils'
import { soundManager } from '../sound-manager'
import { Maximize2, Pipette } from 'lucide-react'
import { cn } from 'cn'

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
  textStyle?: TextNoteStyle
  onTextStyleChange?: (style: TextNoteStyle) => void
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
  textStyle = 'pill',
  onTextStyleChange,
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
                className={cn(
                  'px-2.5 py-0.5 rounded-full transition-all duration-100 ease-out active:scale-95',
                  highlighterMode === 'text'
                    ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                    : 'text-muted-foreground'
                )}
              >
                Snap Text
              </button>
              <button
                type="button"
                onClick={() => onHighlighterModeChange('freehand')}
                className={cn(
                  'px-2.5 py-0.5 rounded-full transition-all duration-100 ease-out active:scale-95',
                  highlighterMode === 'freehand'
                    ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                    : 'text-muted-foreground'
                )}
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
                  onClick={() => {
                    onHighlighterColorChange(colorKey)
                    soundManager.playOneShot('highlighter', colorKey)
                  }}
                  className={cn(
                    'relative flex size-7 items-center justify-center rounded-full transition-transform duration-100 ease-out active:scale-90 shadow-2xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85'
                  )}
                  style={{ backgroundColor: item.hex }}
                  title={item.name}
                >
                  {isSelected && <span className="size-1.5 rounded-full bg-black/75 shadow-xs" />}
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
                  onClick={() => {
                    onPenColorChange(c)
                    soundManager.playOneShot('pen')
                  }}
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full transition-transform duration-100 ease-out active:scale-90 shadow-2xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85'
                  )}
                  style={{ backgroundColor: c }}
                  title={`Color: ${c}`}
                >
                  {isSelected && <span className="size-1.5 rounded-full bg-white shadow-xs" />}
                </button>
              )
            })}
            <ColorPicker
              value={penColor}
              onValueChange={(val) => {
                if (val) onPenColorChange(val)
              }}
              swatches={PEN_PRESET_COLORS}
            >
              <ColorPickerTrigger
                variant="ghost"
                size="icon-xs"
                title="Custom pen color picker"
                className="relative flex size-7 cursor-pointer items-center justify-center rounded-full border border-border p-0 shadow-2xs overflow-hidden transition-transform duration-100 active:scale-90"
              >
                <ColorPickerSwatch shape="circle" className="size-full" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <Pipette className="size-3 text-white drop-shadow-xs" />
                </span>
              </ColorPickerTrigger>
              <ColorPickerContent align="center" side="top" />
            </ColorPicker>
          </div>

          <Separator orientation="vertical" className="h-4" />

          {/* Pen Width with clearly visible line bar and label */}
          <div className="flex items-center gap-1 bg-background rounded-full p-0.5 border">
            {[
              { width: 2, label: 'Thin', barHeight: 'h-[2px]' },
              { width: 4, label: 'Med', barHeight: 'h-[4px]' },
              { width: 8, label: 'Thick', barHeight: 'h-[7px]' },
            ].map(({ width: w, label, barHeight }) => {
              const isSelected = penWidth === w || (w === 4 && penWidth !== 2 && penWidth !== 8)
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onPenWidthChange(w)}
                  className={cn(
                    'flex h-7 px-2 items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-all duration-100 ease-out active:scale-95',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                      : 'text-muted-foreground hover:bg-muted/50'
                  )}
                  title={`Thickness: ${label}`}
                >
                  <span className={cn('w-2.5 rounded-full bg-current', barHeight)} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {currentTool === 'text' && (
        <div className="flex items-center gap-2">
          {onTextStyleChange && (
            <>
              <div className="flex items-center rounded-full bg-muted/60 p-0.5 border text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => onTextStyleChange('pill')}
                  className={cn(
                    'px-2 py-0.5 rounded-full transition-all duration-100 ease-out active:scale-95',
                    textStyle === 'pill'
                      ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'text-muted-foreground'
                  )}
                >
                  Pill
                </button>
                <button
                  type="button"
                  onClick={() => onTextStyleChange('plain')}
                  className={cn(
                    'px-2 py-0.5 rounded-full transition-all duration-100 ease-out active:scale-95',
                    textStyle === 'plain'
                      ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'text-muted-foreground'
                  )}
                >
                  Plain
                </button>
              </div>
              <Separator orientation="vertical" className="h-4" />
            </>
          )}

          <div className="flex items-center gap-1 bg-background rounded-full p-0.5 border">
            {[14, 18, 24].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onTextSizeChange(sz)}
                className={cn(
                  'flex h-7 px-2 items-center justify-center rounded-full text-[11px] font-semibold transition-all duration-100 ease-out active:scale-95',
                  textSize === sz
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-muted/50'
                )}
              >
                {sz}px
              </button>
            ))}
          </div>

          <Separator orientation="vertical" className="h-4" />

          <div className="flex items-center gap-1.5">
            {TEXT_PRESET_COLORS.map((c) => {
              const isSelected = textColor.toLowerCase() === c.toLowerCase()
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onTextColorChange(c)}
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full transition-transform duration-100 ease-out active:scale-90 shadow-2xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85'
                  )}
                  style={{ backgroundColor: c }}
                >
                  {isSelected && <span className="size-1 rounded-full bg-white shadow-xs" />}
                </button>
              )
            })}

            <ColorPicker
              value={textColor}
              onValueChange={(val) => {
                if (val) onTextColorChange(val)
              }}
              swatches={TEXT_PRESET_COLORS}
            >
              <ColorPickerTrigger
                variant="ghost"
                size="icon-xs"
                title="Custom text color picker"
                className="relative flex size-6 cursor-pointer items-center justify-center rounded-full border border-border p-0 shadow-2xs overflow-hidden transition-transform duration-100 active:scale-90"
              >
                <ColorPickerSwatch shape="circle" className="size-full" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <Pipette className="size-3 text-white drop-shadow-xs" />
                </span>
              </ColorPickerTrigger>
              <ColorPickerContent align="center" side="top" />
            </ColorPicker>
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
            className="h-6 px-1.5 text-[11px] active:scale-95 transition-transform"
          >
            <Maximize2 className="size-3 mr-1" /> Fit Width
          </Button>
        </div>
      )}
    </div>
  )
}
