'use client'

import * as React from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import { ListTree, X } from 'lucide-react'
import { Button } from '@/src/components/ui/button'
import { cn } from 'cn'

interface OutlineHeading {
  id: string
  level: number
  text: string
  pos: number
}

interface NoteOutlineProps {
  editor: Editor
  open: boolean
  onClose: () => void
}

export function NoteOutline({ editor, open, onClose }: NoteOutlineProps) {
  const headings = useEditorState({
    editor,
    selector: (ctx) => {
      const list: OutlineHeading[] = []
      ctx.editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading') {
          const level = (node.attrs?.level as number) || 1
          const text = node.textContent.trim()
          if (text) {
            list.push({
              id: `${pos}-${level}`,
              level,
              text,
              pos,
            })
          }
        }
      })
      return list
    },
  })

  if (!open) return null

  const jumpToHeading = (pos: number) => {
    editor
      .chain()
      .focus()
      .setTextSelection(pos + 1)
      .scrollIntoView()
      .run()
  }

  return (
    <aside className="w-full lg:w-60 shrink-0 rounded-2xl border bg-card p-3.5 shadow-2xs space-y-2.5 self-start lg:sticky lg:top-16">
      <div className="flex items-center justify-between border-b pb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <ListTree className="size-3.5 text-primary" />
          <span>Outline</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onClose}
          title="Close Outline"
        >
          <X className="size-3.5" />
        </Button>
      </div>

      {headings.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-2">
          Add headings (H1–H3) to see a navigable outline here.
        </p>
      ) : (
        <nav className="space-y-0.5 max-h-[60vh] overflow-y-auto pr-1">
          {headings.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => jumpToHeading(h.pos)}
              className={cn(
                'block w-full truncate rounded-md px-2 py-1 text-left text-xs transition-colors hover:bg-muted hover:text-foreground',
                h.level === 1 && 'font-semibold text-foreground',
                h.level === 2 && 'pl-4 text-muted-foreground font-medium',
                h.level >= 3 && 'pl-6 text-muted-foreground/80'
              )}
              title={h.text}
            >
              {h.text}
            </button>
          ))}
        </nav>
      )}
    </aside>
  )
}
