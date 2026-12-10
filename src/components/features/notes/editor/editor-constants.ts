export interface HighlightColorOption {
  label: string
  color: string
  swatchClass: string
}

export const HIGHLIGHT_COLORS: HighlightColorOption[] = [
  { label: 'Yellow', color: '#fef08a', swatchClass: 'bg-yellow-200 border-yellow-400' },
  { label: 'Green', color: '#bbf7d0', swatchClass: 'bg-green-200 border-green-400' },
  { label: 'Blue', color: '#bfdbfe', swatchClass: 'bg-blue-200 border-blue-400' },
  { label: 'Pink', color: '#fbcfe8', swatchClass: 'bg-pink-200 border-pink-400' },
  { label: 'Orange', color: '#fed7aa', swatchClass: 'bg-orange-200 border-orange-400' },
]

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return ''
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed}`
}
