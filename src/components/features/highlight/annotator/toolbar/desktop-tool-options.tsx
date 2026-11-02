'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HighlighterMode,
  TextNoteStyle,
  HIGHLIGHTER_SOUND_MAP,
} from '@/src/types/highlight'
import { Separator } from '@/src/components/ui/separator'
import {
  ColorPicker,
  ColorPickerTrigger,
  ColorPickerContent,
  ColorPickerSwatch,
} from '@/src/components/reui/color-picker'
import { PEN_PRESET_COLORS, TEXT_PRESET_COLORS } from '../annotator-utils'
import { soundManager } from '../sound-manager'
import { Hand, Eraser, TextCursor, PencilLine, Pipette, MessageSquare, Type } from 'lucide-react'
import { cn } from 'cn'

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
  textStyle?: TextNoteStyle
  onTextStyleChange?: (style: TextNoteStyle) => void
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
  textStyle = 'pill',
  onTextStyleChange,
}: DesktopToolOptionsProps) {
  return (
    <div className="flex items-center gap-2 shrink-0 flex-nowrap">
      {currentTool === 'select' && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground px-2.5 py-1 bg-muted/40 rounded-lg border border-border/40 shadow-2xs">
          <Hand className="size-3.5 text-primary" />
          <span>Pan and scroll freely</span>
        </div>
      )}

      {currentTool === 'highlighter' && (
        <div className="flex items-center gap-2 bg-muted/40 border border-border/40 rounded-xl p-1 shadow-2xs">
          {/* Mode Toggle: Text Snap vs Freehand */}
          {onHighlighterModeChange && (
            <div className="flex items-center rounded-lg bg-background p-0.5 border shadow-2xs text-[11px] font-medium">
              <button
                type="button"
                onClick={() => onHighlighterModeChange('text')}
                title="Snap directly to words and text lines"
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-md transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                  highlighterMode === 'text'
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <TextCursor className="size-3" />
                Snap Text
              </button>

              <button
                type="button"
                onClick={() => onHighlighterModeChange('freehand')}
                title="Freehand marker swipe across page"
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-md transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                  highlighterMode === 'freehand'
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <PencilLine className="size-3" />
                Freehand
              </button>
            </div>
          )}

          <Separator orientation="vertical" className="h-4" />

          {/* Color Swatches with instant sound preview */}
          <div className="flex items-center gap-1.5 px-0.5">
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
                  title={item.name}
                  className={cn(
                    'relative flex size-6.5 items-center justify-center rounded-full transition-transform duration-100 ease-out hover:scale-115 active:scale-90 cursor-pointer shadow-xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85 hover:opacity-100'
                  )}
                  style={{ backgroundColor: item.hex }}
                >
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-black/75 shadow-xs" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {currentTool === 'pen' && (
        <div className="flex items-center gap-1.5 bg-muted/40 border border-border/40 rounded-xl p-1 shadow-2xs">
          {/* Preset Colors */}
          <div className="flex items-center gap-1">
            {PEN_PRESET_COLORS.map((c) => {
              const isSelected = penColor.toLowerCase() === c.toLowerCase()
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onPenColorChange(c)
                    soundManager.playOneShot('pen')
                  }}
                  title={`Color: ${c}`}
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full transition-transform duration-100 ease-out hover:scale-115 active:scale-90 cursor-pointer shadow-2xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85 hover:opacity-100'
                  )}
                  style={{ backgroundColor: c }}
                >
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-white shadow-xs" />
                  )}
                </button>
              )
            })}

            {/* ReUI Color Picker */}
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
                className="relative flex size-6 cursor-pointer items-center justify-center rounded-full border border-border p-0 shadow-2xs overflow-hidden transition-transform duration-100 hover:scale-115 active:scale-90"
              >
                <ColorPickerSwatch shape="circle" className="size-full" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <Pipette className="size-3 text-white drop-shadow-xs" />
                </span>
              </ColorPickerTrigger>
              <ColorPickerContent align="center" />
            </ColorPicker>
          </div>

          <Separator orientation="vertical" className="h-4 mx-0.5" />

          {/* Pen Width with clearly visible stroke preview and label */}
          <div className="flex items-center gap-1 bg-background rounded-lg p-0.5 border shadow-2xs">
            {[
              { width: 2, label: 'Thin', px: '2px', barHeight: 'h-[2px]' },
              { width: 4, label: 'Med', px: '4px', barHeight: 'h-[4px]' },
              { width: 8, label: 'Thick', px: '8px', barHeight: 'h-[7px]' },
            ].map(({ width: w, label, px, barHeight }) => {
              const isSelected = penWidth === w || (w === 4 && penWidth !== 2 && penWidth !== 8)
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onPenWidthChange(w)}
                  title={`${label} (${px})`}
                  className={cn(
                    'flex h-6 px-2 items-center justify-center gap-1.5 rounded text-[11px] font-medium transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  <span className={cn('w-3.5 rounded-full bg-current', barHeight)} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {currentTool === 'text' && (
        <div className="flex items-center gap-1.5 bg-muted/40 border border-border/40 rounded-xl p-1 shadow-2xs">
          {/* Note Style Toggle: Callout Pill vs Plain Text */}
          {onTextStyleChange && (
            <>
              <div className="flex items-center rounded-lg bg-background p-0.5 border shadow-2xs text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => onTextStyleChange('pill')}
                  title="Callout Pill with background"
                  className={cn(
                    'flex items-center gap-1 px-2 py-1 rounded-md transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                    textStyle === 'pill'
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <MessageSquare className="size-3" />
                  Pill
                </button>
                <button
                  type="button"
                  onClick={() => onTextStyleChange('plain')}
                  title="Plain transparent text"
                  className={cn(
                    'flex items-center gap-1 px-2 py-1 rounded-md transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                    textStyle === 'plain'
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Type className="size-3" />
                  Plain
                </button>
              </div>

              <Separator orientation="vertical" className="h-4 mx-0.5" />
            </>
          )}

          {/* Font Size Selector */}
          <div className="flex items-center gap-1 bg-background rounded-lg p-0.5 border shadow-2xs">
            {[14, 18, 24].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onTextSizeChange(sz)}
                title={`Font size: ${sz}px`}
                className={cn(
                  'flex h-6 px-2 items-center justify-center rounded text-[11px] font-semibold transition-all duration-100 ease-out active:scale-95 cursor-pointer',
                  textSize === sz
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
              >
                {sz}px
              </button>
            ))}
          </div>

          <Separator orientation="vertical" className="h-4 mx-0.5" />

          {/* Text Color Swatches + Custom Color Picker */}
          <div className="flex items-center gap-1">
            {TEXT_PRESET_COLORS.map((c) => {
              const isSelected = textColor.toLowerCase() === c.toLowerCase()
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onTextColorChange(c)}
                  title={`Text color: ${c}`}
                  className={cn(
                    'flex size-5.5 items-center justify-center rounded-full transition-transform duration-100 ease-out hover:scale-115 active:scale-90 cursor-pointer shadow-2xs',
                    isSelected
                      ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                      : 'opacity-85 hover:opacity-100'
                  )}
                  style={{ backgroundColor: c }}
                >
                  {isSelected && (
                    <span className="size-1 rounded-full bg-white shadow-xs" />
                  )}
                </button>
              )
            })}

            {/* ReUI Color Picker */}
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
                className="relative flex size-5.5 cursor-pointer items-center justify-center rounded-full border border-border p-0 shadow-2xs overflow-hidden transition-transform duration-100 hover:scale-115 active:scale-90"
              >
                <ColorPickerSwatch shape="circle" className="size-full" />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <Pipette className="size-3 text-white drop-shadow-xs" />
                </span>
              </ColorPickerTrigger>
              <ColorPickerContent align="center" />
            </ColorPicker>
          </div>
        </div>
      )}

      {currentTool === 'eraser' && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground px-2.5 py-1 bg-muted/40 rounded-lg border border-border/40 shadow-2xs">
          <Eraser className="size-3.5 text-primary" />
          <span>Click or drag to erase strokes & text notes</span>
        </div>
      )}
    </div>
  )
}
