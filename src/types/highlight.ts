export interface HighlightDocument {
  id: string
  user_id: string
  title: string
  file_path: string
  file_size: number
  tags: string[]
  annotations: PageAnnotations[]
  created_at: string
  updated_at: string
}

export type HighlightDocumentListItem = Omit<HighlightDocument, 'annotations'> & {
  annotation_count: number
}

export type HighlighterColor = 'yellow' | 'blue' | 'red' | 'green'

export type HighlighterMode = 'text' | 'freehand'

export type ToolType = 'select' | 'highlighter' | 'pen' | 'text' | 'eraser'

export interface Point {
  x: number
  y: number
}

export interface DrawingStroke {
  id: string
  type: 'highlighter' | 'pen'
  color: string // For highlighter: hex from HIGHLIGHTER_SOUND_MAP (or color key); For pen: any hex/rgba
  width: number
  opacity: number
  points: Point[]
  rect?: {
    x: number
    y: number
    width: number
    height: number
  }
}

export type TextNoteStyle = 'pill' | 'plain'

export interface TextAnnotation {
  id: string
  x: number
  y: number
  text: string
  color: string
  fontSize: number
  style?: TextNoteStyle
}

export interface PageAnnotations {
  pageNumber: number
  strokes: DrawingStroke[]
  texts: TextAnnotation[]
}

export const HIGHLIGHTER_SOUND_MAP: Record<HighlighterColor, { name: string; sound: string; hex: string }> = {
  yellow: {
    name: 'Yellow (Dirt)',
    sound: '/soundEffects/MC-DIRT(yellow).MP3',
    hex: '#fde047', // vivid warm yellow
  },
  blue: {
    name: 'Blue (Gravel)',
    sound: '/soundEffects/MC-Gravel(blue).MP3',
    hex: '#60a5fa', // bright sky blue
  },
  red: {
    name: 'Red (Stone)',
    sound: '/soundEffects/MC-Stone(red).MP3',
    hex: '#f87171', // soft coral red
  },
  green: {
    name: 'Green (Wood)',
    sound: '/soundEffects/MC-Wood(green).MP3',
    hex: '#4ade80', // fresh green
  },
}

export const PEN_SOUND = '/soundEffects/MC-Sand(extra).MP3'

