export interface NoteDocument {
  id: string
  user_id: string
  title: string
  tags: string[]
  content: string // Tiptap HTML content
  plain_text: string // Plain text for card previews & search
  created_at: string
  updated_at: string
}

export type NoteDocumentListItem = Omit<NoteDocument, 'content'>

export interface CreateNoteInput {
  title: string
  tags?: string[]
  content?: string
  plain_text?: string
}

export interface UpdateNoteInput {
  title?: string
  tags?: string[]
  content?: string
  plain_text?: string
}

export type PageRotation = 0 | 90 | 180 | 270

export interface ScanPageItem {
  id: string
  sourceFileName: string
  pageNumber: number
  dataUrl: string // Base64 image data URL (data:image/jpeg;base64,...)
  rotation: PageRotation
  selected: boolean
  scanned?: boolean
  hasSelectableText?: boolean
  extractedHtml?: string
}

export interface ScanPagePayload {
  sourceFileName: string
  pageNumber: number
  mimeType: string
  base64Data: string // Raw base64 string (without data:...;base64, prefix) or data URL
}
