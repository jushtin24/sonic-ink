'use client'

import * as React from 'react'
import { useState, useEffect, useCallback, useMemo } from 'react'
import type { Editor } from '@tiptap/react'
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListTodo,
  Table as TableIcon,
  Columns2,
  Columns3,
  Quote,
  Code,
  Minus,
} from 'lucide-react'
import { cn } from 'cn'

interface SlashCommandItem {
  id: string
  label: string
  description: string
  keywords: string[]
  icon: React.ComponentType<{ className?: string }>
  action: (editor: Editor) => void
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'h1',
    label: 'Heading 1',
    description: 'Large section heading',
    keywords: ['h1', 'title', 'heading'],
    icon: Heading1,
    action: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    description: 'Medium section heading',
    keywords: ['h2', 'subtitle', 'heading'],
    icon: Heading2,
    action: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    label: 'Heading 3',
    description: 'Small section heading',
    keywords: ['h3', 'heading'],
    icon: Heading3,
    action: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bullet',
    label: 'Bullet List',
    description: 'Unordered bullet points',
    keywords: ['ul', 'list', 'bullet'],
    icon: List,
    action: (ed) => ed.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'ordered',
    label: 'Numbered List',
    description: 'Ordered list with numbers',
    keywords: ['ol', 'list', 'numbered'],
    icon: ListOrdered,
    action: (ed) => ed.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'task',
    label: 'Task Checklist',
    description: 'Interactive to-do checkboxes',
    keywords: ['todo', 'task', 'check', 'checkbox'],
    icon: ListTodo,
    action: (ed) => ed.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'table',
    label: 'Table (3×3)',
    description: 'Insert a 3×3 table with header',
    keywords: ['table', 'grid'],
    icon: TableIcon,
    action: (ed) =>
      ed.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    id: 'cols2',
    label: '2 Columns',
    description: 'Side-by-side 2-column layout',
    keywords: ['columns', '2col', 'layout'],
    icon: Columns2,
    action: (ed) => ed.chain().focus().insertColumns(2).run(),
  },
  {
    id: 'cols3',
    label: '3 Columns',
    description: '3-column layout block',
    keywords: ['columns', '3col', 'layout'],
    icon: Columns3,
    action: (ed) => ed.chain().focus().insertColumns(3).run(),
  },
  {
    id: 'quote',
    label: 'Blockquote',
    description: 'Highlight a quote or callout',
    keywords: ['quote', 'blockquote', 'callout'],
    icon: Quote,
    action: (ed) => ed.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'code',
    label: 'Code Block',
    description: 'Monospace code snippet',
    keywords: ['code', 'snippet', 'pre'],
    icon: Code,
    action: (ed) => ed.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'divider',
    label: 'Horizontal Divider',
    description: 'Visual separator line',
    keywords: ['hr', 'divider', 'line'],
    icon: Minus,
    action: (ed) => ed.chain().focus().setHorizontalRule().run(),
  },
]

interface SlashMatch {
  query: string
  from: number
  to: number
  top: number
  left: number
}

interface SlashCommandMenuProps {
  editor: Editor
}

export function SlashCommandMenu({ editor }: SlashCommandMenuProps) {
  const [match, setMatch] = useState<SlashMatch | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)

  const filtered = useMemo(() => {
    if (!match) return []
    const q = match.query.toLowerCase().trim()
    if (!q) return SLASH_COMMANDS
    return SLASH_COMMANDS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
    )
  }, [match])

  const executeCommand = useCallback(
    (item: SlashCommandItem, activeMatch: SlashMatch) => {
      editor
        .chain()
        .focus()
        .deleteRange({ from: activeMatch.from, to: activeMatch.to })
        .run()
      item.action(editor)
      setMatch(null)
    },
    [editor]
  )

  useEffect(() => {
    const updateSlashMatch = () => {
      if (!editor.isFocused || editor.isActive('codeBlock')) {
        setMatch(null)
        return
      }

      const { selection } = editor.state
      if (!selection.empty) {
        setMatch(null)
        return
      }

      const { $from } = selection
      const textBefore = $from.parent.textBetween(
        0,
        $from.parentOffset,
        undefined,
        '\ufffc'
      )

      const regexMatch = /(?:^|\s)\/([a-z0-9 ]*)$/i.exec(textBefore)
      if (!regexMatch) {
        setMatch(null)
        return
      }

      const query = regexMatch[1] || ''
      const slashOffset = regexMatch[0].startsWith(' ') ? 1 : 0
      const matchStartOffset = regexMatch.index + slashOffset
      const from = $from.start() + matchStartOffset
      const to = selection.from

      try {
        const coords = editor.view.coordsAtPos(to)
        const menuHeight = 280
        const spaceBelow = window.innerHeight - coords.bottom
        const top =
          spaceBelow < menuHeight && coords.top > menuHeight
            ? coords.top - menuHeight - 6
            : coords.bottom + 6
        const left = Math.min(coords.left, window.innerWidth - 270)

        setMatch({ query, from, to, top, left })
        setSelectedIndex(0)
      } catch {
        setMatch(null)
      }
    }

    editor.on('selectionUpdate', updateSlashMatch)
    editor.on('update', updateSlashMatch)
    return () => {
      editor.off('selectionUpdate', updateSlashMatch)
      editor.off('update', updateSlashMatch)
    }
  }, [editor])

  useEffect(() => {
    if (!match || filtered.length === 0) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev + 1) % filtered.length)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const item = filtered[selectedIndex]
        if (item) executeCommand(item, match)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setMatch(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [match, filtered, selectedIndex, executeCommand])

  if (!match || filtered.length === 0) return null

  return (
    <div
      style={{ top: match.top, left: match.left }}
      className="fixed z-40 w-64 max-h-68 overflow-y-auto rounded-xl border bg-popover p-1.5 shadow-xl"
    >
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Insert Block
      </div>
      {filtered.map((item, idx) => {
        const Icon = item.icon
        const isSelected = idx === selectedIndex
        return (
          <button
            key={item.id}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              executeCommand(item, match)
            }}
            onMouseEnter={() => setSelectedIndex(idx)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors',
              isSelected
                ? 'bg-primary/10 text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
            )}
          >
            <div
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-md border',
                isSelected
                  ? 'border-primary/40 bg-primary text-primary-foreground'
                  : 'border-border bg-background'
              )}
            >
              <Icon className="size-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-foreground">
                {item.label}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {item.description}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
