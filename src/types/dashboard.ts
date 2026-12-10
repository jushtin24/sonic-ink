export type WorkspaceItemType = 'pdf' | 'note'

export type WorkspaceFeedFilter = 'all' | 'pdf' | 'note'

export interface UnifiedWorkspaceItem {
  id: string
  type: WorkspaceItemType
  title: string
  href: string
  tags: string[]
  createdAt: string
  updatedAt: string
  metricLabel: string
  secondaryPreview?: string
  annotationCount?: number
  fileSize?: number
  wordCount?: number
}

export interface DashboardKpiMetrics {
  totalPdfs: number
  totalStorageBytes: number
  annotatedPdfsCount: number
  totalNotes: number
  totalWords: number
  totalAnnotations: number
  totalHighlightStrokes: number
  totalPenStrokes: number
  totalTextAnnotations: number
  totalAnnotatedPages: number
  totalUniqueTags: number
  pdfOnlyTagsCount: number
  noteOnlyTagsCount: number
  sharedTagsCount: number
}

export type AnnotationBreakdownKey =
  | 'yellow'
  | 'blue'
  | 'red'
  | 'green'
  | 'pen'
  | 'text'

export interface AnnotationBreakdownItem {
  key: AnnotationBreakdownKey
  label: string
  count: number
  percentage: number
  colorHex: string
}

export interface ExtractedNoteTask {
  id: string
  noteId: string
  noteTitle: string
  text: string
  checked: boolean
  updatedAt: string
}

export interface TopicTagStat {
  tag: string
  pdfCount: number
  noteCount: number
  totalCount: number
}
