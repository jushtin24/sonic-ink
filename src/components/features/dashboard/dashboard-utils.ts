import {
  HIGHLIGHTER_SOUND_MAP,
  type HighlightDocument,
  type HighlighterColor,
} from '@/src/types/highlight'
import type { NoteDocument } from '@/src/types/notes'
import type {
  AnnotationBreakdownItem,
  DashboardKpiMetrics,
  ExtractedNoteTask,
  TopicTagStat,
  UnifiedWorkspaceItem,
} from '@/src/types/dashboard'

const VALID_HIGHLIGHTER_COLORS = new Set<HighlighterColor>([
  'yellow',
  'blue',
  'red',
  'green',
])

const HIGHLIGHTER_HEX_TO_COLOR = new Map<string, HighlighterColor>(
  (
    Object.entries(HIGHLIGHTER_SOUND_MAP) as Array<
      [HighlighterColor, { name: string; sound: string; hex: string }]
    >
  ).map(([colorKey, info]) => [info.hex.trim().toLowerCase(), colorKey])
)

function resolveHighlighterColor(
  rawColor: string | null | undefined
): HighlighterColor {
  const normalized = rawColor?.trim().toLowerCase() ?? ''
  if (VALID_HIGHLIGHTER_COLORS.has(normalized as HighlighterColor)) {
    return normalized as HighlighterColor
  }
  return HIGHLIGHTER_HEX_TO_COLOR.get(normalized) ?? 'yellow'
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return dateStr
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })
  } catch {
    return dateStr
  }
}

export function countWords(text: string | null | undefined): number {
  if (!text) return 0
  const trimmed = text.replace(/\s+/g, ' ').trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

export function countDocumentAnnotations(doc: HighlightDocument) {
  let highlighterCount = 0
  let penCount = 0
  let textCount = 0
  let annotatedPages = 0

  const byHighlighterColor: Record<HighlighterColor, number> = {
    yellow: 0,
    blue: 0,
    red: 0,
    green: 0,
  }

  for (const page of doc.annotations || []) {
    const strokes = page.strokes || []
    const texts = page.texts || []

    if (strokes.length > 0 || texts.length > 0) {
      annotatedPages += 1
    }

    for (const stroke of strokes) {
      if (stroke.type === 'highlighter') {
        highlighterCount += 1
        const resolvedColor = resolveHighlighterColor(stroke.color)
        byHighlighterColor[resolvedColor] += 1
      } else if (stroke.type === 'pen') {
        penCount += 1
      }
    }

    textCount += texts.length
  }

  return {
    total: highlighterCount + penCount + textCount,
    highlighterCount,
    penCount,
    textCount,
    annotatedPages,
    byHighlighterColor,
  }
}

function normalizeTags(tags: string[] | null | undefined): string[] {
  if (!Array.isArray(tags)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    const normalized = raw?.trim().toLowerCase()
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized)
      result.push(normalized)
    }
  }
  return result
}

export function computeDashboardKpis(
  documents: HighlightDocument[],
  notes: NoteDocument[]
): DashboardKpiMetrics {
  let totalStorageBytes = 0
  let annotatedPdfsCount = 0
  let totalAnnotations = 0
  let totalHighlightStrokes = 0
  let totalPenStrokes = 0
  let totalTextAnnotations = 0
  let totalAnnotatedPages = 0

  const pdfTags = new Set<string>()
  for (const doc of documents) {
    totalStorageBytes += doc.file_size || 0
    const counts = countDocumentAnnotations(doc)
    if (counts.total > 0) {
      annotatedPdfsCount += 1
    }
    totalAnnotations += counts.total
    totalHighlightStrokes += counts.highlighterCount
    totalPenStrokes += counts.penCount
    totalTextAnnotations += counts.textCount
    totalAnnotatedPages += counts.annotatedPages

    for (const tag of normalizeTags(doc.tags)) {
      pdfTags.add(tag)
    }
  }

  let totalWords = 0
  const noteTags = new Set<string>()
  for (const note of notes) {
    totalWords += countWords(note.plain_text)
    for (const tag of normalizeTags(note.tags)) {
      noteTags.add(tag)
    }
  }

  const allTags = new Set<string>([...pdfTags, ...noteTags])
  let sharedTagsCount = 0
  let pdfOnlyTagsCount = 0
  let noteOnlyTagsCount = 0

  for (const tag of allTags) {
    const inPdf = pdfTags.has(tag)
    const inNote = noteTags.has(tag)
    if (inPdf && inNote) {
      sharedTagsCount += 1
    } else if (inPdf) {
      pdfOnlyTagsCount += 1
    } else if (inNote) {
      noteOnlyTagsCount += 1
    }
  }

  return {
    totalPdfs: documents.length,
    totalStorageBytes,
    annotatedPdfsCount,
    totalNotes: notes.length,
    totalWords,
    totalAnnotations,
    totalHighlightStrokes,
    totalPenStrokes,
    totalTextAnnotations,
    totalAnnotatedPages,
    totalUniqueTags: allTags.size,
    pdfOnlyTagsCount,
    noteOnlyTagsCount,
    sharedTagsCount,
  }
}

export function buildUnifiedWorkspaceItems(
  documents: HighlightDocument[],
  notes: NoteDocument[]
): UnifiedWorkspaceItem[] {
  const pdfItems: UnifiedWorkspaceItem[] = documents.map((doc) => {
    const counts = countDocumentAnnotations(doc)
    const sizeLabel = formatFileSize(doc.file_size)
    const marksLabel =
      counts.total === 0
        ? 'No marks yet'
        : `${counts.total} ${counts.total === 1 ? 'mark' : 'marks'}`

    const secondaryPreview =
      counts.annotatedPages > 0
        ? `Annotated across ${counts.annotatedPages} ${
            counts.annotatedPages === 1 ? 'page' : 'pages'
          }`
        : 'Ready for sound-reactive highlighting and ink notes'

    return {
      id: doc.id,
      type: 'pdf',
      title: doc.title,
      href: `/highlight/${doc.id}`,
      tags: normalizeTags(doc.tags),
      createdAt: doc.created_at,
      updatedAt: doc.updated_at || doc.created_at,
      metricLabel: `${marksLabel} · ${sizeLabel}`,
      secondaryPreview,
      annotationCount: counts.total,
      fileSize: doc.file_size,
    }
  })

  const noteItems: UnifiedWorkspaceItem[] = notes.map((note) => {
    const words = countWords(note.plain_text)
    const snippet = (note.plain_text || '').replace(/\s+/g, ' ').trim()

    return {
      id: note.id,
      type: 'note',
      title: note.title,
      href: `/notes/${note.id}`,
      tags: normalizeTags(note.tags),
      createdAt: note.created_at,
      updatedAt: note.updated_at || note.created_at,
      metricLabel:
        words > 0 ? `${words} ${words === 1 ? 'word' : 'words'}` : 'Empty note',
      secondaryPreview: snippet || undefined,
      wordCount: words,
    }
  })

  return [...pdfItems, ...noteItems].sort((a, b) => {
    const timeA = new Date(a.updatedAt).getTime() || 0
    const timeB = new Date(b.updatedAt).getTime() || 0
    return timeB - timeA
  })
}

export function computeAnnotationBreakdown(
  documents: HighlightDocument[]
): { total: number; items: AnnotationBreakdownItem[] } {
  const counts: Record<AnnotationBreakdownItem['key'], number> = {
    yellow: 0,
    blue: 0,
    red: 0,
    green: 0,
    pen: 0,
    text: 0,
  }

  for (const doc of documents) {
    const docCounts = countDocumentAnnotations(doc)
    counts.yellow += docCounts.byHighlighterColor.yellow
    counts.blue += docCounts.byHighlighterColor.blue
    counts.red += docCounts.byHighlighterColor.red
    counts.green += docCounts.byHighlighterColor.green
    counts.pen += docCounts.penCount
    counts.text += docCounts.textCount
  }

  const total =
    counts.yellow +
    counts.blue +
    counts.red +
    counts.green +
    counts.pen +
    counts.text

  const toPct = (count: number) =>
    total > 0 ? Math.round((count / total) * 100) : 0

  const items: AnnotationBreakdownItem[] = [
    {
      key: 'yellow',
      label: HIGHLIGHTER_SOUND_MAP.yellow.name,
      count: counts.yellow,
      percentage: toPct(counts.yellow),
      colorHex: HIGHLIGHTER_SOUND_MAP.yellow.hex,
    },
    {
      key: 'blue',
      label: HIGHLIGHTER_SOUND_MAP.blue.name,
      count: counts.blue,
      percentage: toPct(counts.blue),
      colorHex: HIGHLIGHTER_SOUND_MAP.blue.hex,
    },
    {
      key: 'red',
      label: HIGHLIGHTER_SOUND_MAP.red.name,
      count: counts.red,
      percentage: toPct(counts.red),
      colorHex: HIGHLIGHTER_SOUND_MAP.red.hex,
    },
    {
      key: 'green',
      label: HIGHLIGHTER_SOUND_MAP.green.name,
      count: counts.green,
      percentage: toPct(counts.green),
      colorHex: HIGHLIGHTER_SOUND_MAP.green.hex,
    },
    {
      key: 'pen',
      label: 'Pen Ink (Sand)',
      count: counts.pen,
      percentage: toPct(counts.pen),
      colorHex: '#fb923c',
    },
    {
      key: 'text',
      label: 'Text Notes',
      count: counts.text,
      percentage: toPct(counts.text),
      colorHex: '#94a3b8',
    },
  ]

  return { total, items }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const num = Number(code)
      return Number.isFinite(num) ? String.fromCharCode(num) : ''
    })
}

function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractTasksFromNotes(notes: NoteDocument[]): {
  pending: ExtractedNoteTask[]
  completedCount: number
  totalCount: number
} {
  const pending: ExtractedNoteTask[] = []
  let completedCount = 0
  let totalCount = 0

  const taskItemRegex = /<li\b([^>]*)>([\s\S]*?)(?=<li\b|<\/ul>|$)/gi

  for (const note of notes) {
    if (!note.content) continue

    taskItemRegex.lastIndex = 0
    let match: RegExpExecArray | null
    let itemIndex = 0

    while ((match = taskItemRegex.exec(note.content)) !== null) {
      const attrs = match[1] || ''
      const innerHtml = match[2] || ''

      const checkedMatch = /data-checked=["'](true|false)["']/i.exec(attrs)
      const isTaskItem =
        Boolean(checkedMatch) || /data-type=["']taskItem["']/i.test(attrs)

      if (!isTaskItem) continue

      const checked = checkedMatch
        ? checkedMatch[1].toLowerCase() === 'true'
        : false

      // Prefer the first <p> inside the task item so nested sublists don't pollute the task label
      const paragraphMatch = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(innerHtml)
      const rawText = paragraphMatch
        ? stripHtmlTags(paragraphMatch[1])
        : stripHtmlTags(innerHtml.replace(/<ul[\s\S]*?<\/ul>/gi, ''))

      if (!rawText) continue

      totalCount += 1
      if (checked) {
        completedCount += 1
      } else {
        pending.push({
          id: `${note.id}-task-${itemIndex}`,
          noteId: note.id,
          noteTitle: note.title,
          text: rawText,
          checked: false,
          updatedAt: note.updated_at || note.created_at,
        })
      }
      itemIndex += 1
    }
  }

  pending.sort((a, b) => {
    const timeA = new Date(a.updatedAt).getTime() || 0
    const timeB = new Date(b.updatedAt).getTime() || 0
    return timeB - timeA
  })

  return {
    pending,
    completedCount,
    totalCount,
  }
}

export function computeTopicTagStats(
  documents: HighlightDocument[],
  notes: NoteDocument[]
): TopicTagStat[] {
  const map = new Map<string, { pdfCount: number; noteCount: number }>()

  for (const doc of documents) {
    for (const tag of normalizeTags(doc.tags)) {
      const entry = map.get(tag) || { pdfCount: 0, noteCount: 0 }
      entry.pdfCount += 1
      map.set(tag, entry)
    }
  }

  for (const note of notes) {
    for (const tag of normalizeTags(note.tags)) {
      const entry = map.get(tag) || { pdfCount: 0, noteCount: 0 }
      entry.noteCount += 1
      map.set(tag, entry)
    }
  }

  return Array.from(map.entries())
    .map(([tag, counts]) => ({
      tag,
      pdfCount: counts.pdfCount,
      noteCount: counts.noteCount,
      totalCount: counts.pdfCount + counts.noteCount,
    }))
    .sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount
      return a.tag.localeCompare(b.tag)
    })
}

export interface DashboardSummary {
  kpis: DashboardKpiMetrics
  unifiedItems: UnifiedWorkspaceItem[]
  breakdown: { total: number; items: AnnotationBreakdownItem[] }
  noteTasks: {
    pending: ExtractedNoteTask[]
    completedCount: number
    totalCount: number
  }
  tagStats: TopicTagStat[]
}

export function computeDashboardSummary(
  documents: HighlightDocument[],
  notes: NoteDocument[]
): DashboardSummary {
  let totalStorageBytes = 0
  let annotatedPdfsCount = 0
  let totalAnnotations = 0
  let totalHighlightStrokes = 0
  let totalPenStrokes = 0
  let totalTextAnnotations = 0
  let totalAnnotatedPages = 0

  const breakdownCounts: Record<AnnotationBreakdownItem['key'], number> = {
    yellow: 0,
    blue: 0,
    red: 0,
    green: 0,
    pen: 0,
    text: 0,
  }

  const tagMap = new Map<string, { pdfCount: number; noteCount: number }>()
  const pdfTags = new Set<string>()
  const pdfItems: UnifiedWorkspaceItem[] = []

  for (const doc of documents) {
    totalStorageBytes += doc.file_size || 0
    const counts = countDocumentAnnotations(doc)
    if (counts.total > 0) {
      annotatedPdfsCount += 1
    }
    totalAnnotations += counts.total
    totalHighlightStrokes += counts.highlighterCount
    totalPenStrokes += counts.penCount
    totalTextAnnotations += counts.textCount
    totalAnnotatedPages += counts.annotatedPages

    breakdownCounts.yellow += counts.byHighlighterColor.yellow
    breakdownCounts.blue += counts.byHighlighterColor.blue
    breakdownCounts.red += counts.byHighlighterColor.red
    breakdownCounts.green += counts.byHighlighterColor.green
    breakdownCounts.pen += counts.penCount
    breakdownCounts.text += counts.textCount

    const docTags = normalizeTags(doc.tags)
    for (const tag of docTags) {
      pdfTags.add(tag)
      const entry = tagMap.get(tag) || { pdfCount: 0, noteCount: 0 }
      entry.pdfCount += 1
      tagMap.set(tag, entry)
    }

    const sizeLabel = formatFileSize(doc.file_size)
    const marksLabel =
      counts.total === 0
        ? 'No marks yet'
        : `${counts.total} ${counts.total === 1 ? 'mark' : 'marks'}`
    const secondaryPreview =
      counts.annotatedPages > 0
        ? `Annotated across ${counts.annotatedPages} ${
            counts.annotatedPages === 1 ? 'page' : 'pages'
          }`
        : 'Ready for sound-reactive highlighting and ink notes'

    pdfItems.push({
      id: doc.id,
      type: 'pdf',
      title: doc.title,
      href: `/highlight/${doc.id}`,
      tags: docTags,
      createdAt: doc.created_at,
      updatedAt: doc.updated_at || doc.created_at,
      metricLabel: `${marksLabel} · ${sizeLabel}`,
      secondaryPreview,
      annotationCount: counts.total,
      fileSize: doc.file_size,
    })
  }

  let totalWords = 0
  const noteTags = new Set<string>()
  const noteItems: UnifiedWorkspaceItem[] = []

  for (const note of notes) {
    const words = countWords(note.plain_text)
    totalWords += words
    const snippet = (note.plain_text || '').replace(/\s+/g, ' ').trim()

    const nTags = normalizeTags(note.tags)
    for (const tag of nTags) {
      noteTags.add(tag)
      const entry = tagMap.get(tag) || { pdfCount: 0, noteCount: 0 }
      entry.noteCount += 1
      tagMap.set(tag, entry)
    }

    noteItems.push({
      id: note.id,
      type: 'note',
      title: note.title,
      href: `/notes/${note.id}`,
      tags: nTags,
      createdAt: note.created_at,
      updatedAt: note.updated_at || note.created_at,
      metricLabel:
        words > 0 ? `${words} ${words === 1 ? 'word' : 'words'}` : 'Empty note',
      secondaryPreview: snippet || undefined,
      wordCount: words,
    })
  }

  const allTags = new Set<string>([...pdfTags, ...noteTags])
  let sharedTagsCount = 0
  let pdfOnlyTagsCount = 0
  let noteOnlyTagsCount = 0

  for (const tag of allTags) {
    const inPdf = pdfTags.has(tag)
    const inNote = noteTags.has(tag)
    if (inPdf && inNote) sharedTagsCount += 1
    else if (inPdf) pdfOnlyTagsCount += 1
    else if (inNote) noteOnlyTagsCount += 1
  }

  const unifiedItems = [...pdfItems, ...noteItems].sort((a, b) => {
    const timeA = new Date(a.updatedAt).getTime() || 0
    const timeB = new Date(b.updatedAt).getTime() || 0
    return timeB - timeA
  })

  const toPct = (count: number) =>
    totalAnnotations > 0 ? Math.round((count / totalAnnotations) * 100) : 0

  const breakdownItems: AnnotationBreakdownItem[] = [
    {
      key: 'yellow',
      label: HIGHLIGHTER_SOUND_MAP.yellow.name,
      count: breakdownCounts.yellow,
      percentage: toPct(breakdownCounts.yellow),
      colorHex: HIGHLIGHTER_SOUND_MAP.yellow.hex,
    },
    {
      key: 'blue',
      label: HIGHLIGHTER_SOUND_MAP.blue.name,
      count: breakdownCounts.blue,
      percentage: toPct(breakdownCounts.blue),
      colorHex: HIGHLIGHTER_SOUND_MAP.blue.hex,
    },
    {
      key: 'red',
      label: HIGHLIGHTER_SOUND_MAP.red.name,
      count: breakdownCounts.red,
      percentage: toPct(breakdownCounts.red),
      colorHex: HIGHLIGHTER_SOUND_MAP.red.hex,
    },
    {
      key: 'green',
      label: HIGHLIGHTER_SOUND_MAP.green.name,
      count: breakdownCounts.green,
      percentage: toPct(breakdownCounts.green),
      colorHex: HIGHLIGHTER_SOUND_MAP.green.hex,
    },
    {
      key: 'pen',
      label: 'Pen Ink (Sand)',
      count: breakdownCounts.pen,
      percentage: toPct(breakdownCounts.pen),
      colorHex: '#fb923c',
    },
    {
      key: 'text',
      label: 'Text Notes',
      count: breakdownCounts.text,
      percentage: toPct(breakdownCounts.text),
      colorHex: '#94a3b8',
    },
  ]

  const tagStats: TopicTagStat[] = Array.from(tagMap.entries())
    .map(([tag, counts]) => ({
      tag,
      pdfCount: counts.pdfCount,
      noteCount: counts.noteCount,
      totalCount: counts.pdfCount + counts.noteCount,
    }))
    .sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount
      return a.tag.localeCompare(b.tag)
    })

  return {
    kpis: {
      totalPdfs: documents.length,
      totalStorageBytes,
      annotatedPdfsCount,
      totalNotes: notes.length,
      totalWords,
      totalAnnotations,
      totalHighlightStrokes,
      totalPenStrokes,
      totalTextAnnotations,
      totalAnnotatedPages,
      totalUniqueTags: allTags.size,
      pdfOnlyTagsCount,
      noteOnlyTagsCount,
      sharedTagsCount,
    },
    unifiedItems,
    breakdown: { total: totalAnnotations, items: breakdownItems },
    noteTasks: extractTasksFromNotes(notes),
    tagStats,
  }
}
