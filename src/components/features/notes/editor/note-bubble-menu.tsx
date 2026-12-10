'use client'

import * as React from 'react'
import { useState } from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { Button } from '@/src/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/src/components/ui/popover'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Highlighter,
  Link as LinkIcon,
  Unlink,
  Eraser,
} from 'lucide-react'
import { cn } from 'cn'
import { HIGHLIGHT_COLORS, normalizeUrl } from './editor-constants'

interface NoteBubbleMenuProps {
  editor: Editor
}

export function NoteBubbleMenu({ editor }: NoteBubbleMenuProps) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [highlightOpen, setHighlightOpen] = useState(false)

  const state = useEditorState({
    editor,
    selector: (ctx) => {
      const ed = ctx.editor
      return {
        isBold: ed.isActive('bold'),
        isItalic: ed.isActive('italic'),
        isUnderline: ed.isActive('underline'),
        isStrike: ed.isActive('strike'),
        isCode: ed.isActive('code'),
        isHighlight: ed.isActive('highlight'),
        highlightColor: (ed.getAttributes('highlight')?.color as string) || '',
        isLink: ed.isActive('link'),
        linkHref: (ed.getAttributes('link')?.href as string) || '',
      }
    },
  })

  const applyLink = () => {
    const normalized = normalizeUrl(linkUrl)
    if (!normalized) {
      editor.chain().focus().unsetLink().run()
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: normalized })
        .run()
    }
    setLinkOpen(false)
  }

  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: ed, state: edState }) => {
        const { empty } = edState.selection
        if (empty) return false
        if (ed.isActive('codeBlock')) return false
        return true
      }}
      className="z-30 flex items-center gap-0.5 rounded-xl border bg-popover/95 p-1 shadow-lg backdrop-blur-md"
    >
      <Button
        type="button"
        variant={state.isBold ? 'default' : 'ghost'}
        size="icon-xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold"
        className="size-7 rounded-lg"
      >
        <Bold className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={state.isItalic ? 'default' : 'ghost'}
        size="icon-xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic"
        className="size-7 rounded-lg"
      >
        <Italic className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={state.isUnderline ? 'default' : 'ghost'}
        size="icon-xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Underline"
        className="size-7 rounded-lg"
      >
        <Underline className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={state.isStrike ? 'default' : 'ghost'}
        size="icon-xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough"
        className="size-7 rounded-lg"
      >
        <Strikethrough className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant={state.isCode ? 'default' : 'ghost'}
        size="icon-xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleCode().run()}
        title="Inline Code"
        className="size-7 rounded-lg"
      >
        <Code className="size-3.5" />
      </Button>

      <div className="mx-0.5 h-4 w-px bg-border" />

      {/* Multi-color Highlight Picker */}
      <Popover open={highlightOpen} onOpenChange={setHighlightOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant={state.isHighlight ? 'default' : 'ghost'}
              size="icon-xs"
              onMouseDown={(e) => e.preventDefault()}
              title="Highlight"
              className="size-7 rounded-lg"
            />
          }
        >
          <Highlighter className="size-3.5" />
        </PopoverTrigger>
        <PopoverContent align="center" sideOffset={8} className="w-auto p-2">
          <div className="flex items-center gap-1.5">
            {HIGHLIGHT_COLORS.map((opt) => (
              <button
                key={opt.color}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor
                    .chain()
                    .focus()
                    .toggleHighlight({ color: opt.color })
                    .run()
                  setHighlightOpen(false)
                }}
                title={opt.label}
                className={cn(
                  'size-5 rounded-full border transition-transform hover:scale-110',
                  opt.swatchClass,
                  state.highlightColor === opt.color && 'ring-2 ring-primary ring-offset-1'
                )}
              />
            ))}
            {state.isHighlight && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().unsetHighlight().run()
                  setHighlightOpen(false)
                }}
                title="Remove highlight"
                className="ml-0.5 flex size-5 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Eraser className="size-3" />
              </button>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Link Popover */}
      <Popover
        open={linkOpen}
        onOpenChange={(open) => {
          setLinkOpen(open)
          if (open) setLinkUrl(state.linkHref)
        }}
      >
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant={state.isLink ? 'default' : 'ghost'}
              size="icon-xs"
              onMouseDown={(e) => e.preventDefault()}
              title="Link"
              className="size-7 rounded-lg"
            />
          }
        >
          <LinkIcon className="size-3.5" />
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={8} className="w-64 p-2.5 space-y-2">
          <div className="flex gap-1.5">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  applyLink()
                }
              }}
              placeholder="https://example.com"
              className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
            />
            <Button type="button" size="xs" onClick={applyLink}>
              Apply
            </Button>
          </div>
          {state.isLink && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                editor.chain().focus().unsetLink().run()
                setLinkOpen(false)
              }}
              className="w-full justify-start gap-1.5 text-destructive hover:text-destructive"
            >
              <Unlink className="size-3" />
              <span>Remove link</span>
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </BubbleMenu>
  )
}
