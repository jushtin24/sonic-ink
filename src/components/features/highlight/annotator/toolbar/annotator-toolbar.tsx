'use client'

import * as React from 'react'
import {
  ToolType,
  HighlighterColor,
  HighlighterMode,
  TextNoteStyle,
} from '@/src/types/highlight'
import { DesktopToolbar } from './desktop-toolbar'
import { MobileToolbar } from './mobile-toolbar'

export interface AnnotatorToolbarProps {
  variant?: 'desktop' | 'mobile' | 'both'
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
  textStyle?: TextNoteStyle
  onTextStyleChange?: (style: TextNoteStyle) => void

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
  isMuted?: boolean
  onToggleMute?: () => void
}

export function AnnotatorToolbar({
  variant = 'both',
  ...props
}: AnnotatorToolbarProps) {
  if (variant === 'desktop') {
    return <DesktopToolbar {...props} />
  }
  if (variant === 'mobile') {
    return <MobileToolbar {...props} />
  }
  return (
    <>
      <DesktopToolbar {...props} />
      <MobileToolbar {...props} />
    </>
  )
}

export { DesktopToolbar, MobileToolbar }

