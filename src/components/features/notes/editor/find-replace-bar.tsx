'use client'

import * as React from 'react'
import { useState, useMemo, useEffect, useRef } from 'react'
import type { Editor } from '@tiptap/react'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import {
  Search,
  Replace,
  ChevronUp,
  ChevronDown,
  X,
} from 'lucide-react'

interface FindReplaceBarProps {
  editor: Editor
  open: boolean
  onClose: () => void
}

interface TextMatch {
  from: number
  to: number
}

function findMatchesInEditor(editor: Editor, query: string): TextMatch[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  const matches: TextMatch[] = []
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return
    const textLower = node.text.toLowerCase()
    let index = textLower.indexOf(q)
    while (index !== -1) {
      matches.push({
        from: pos + index,
        to: pos + index + q.length,
      })
      index = textLower.indexOf(q, index + Math.max(1, q.length))
    }
  })
  return matches
}

export function FindReplaceBar({ editor, open, onClose }: FindReplaceBarProps) {
  const [query, setQuery] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [showReplace, setShowReplace] = useState(false)
  const [docTick, setDocTick] = useState(0)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20)
    }
  }, [open])

  useEffect(() => {
    const onUpdate = () => setDocTick((t) => t + 1)
    editor.on('update', onUpdate)
    return () => {
      editor.off('update', onUpdate)
    }
  }, [editor])

  const matches = useMemo(
    () => findMatchesInEditor(editor, query),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, query, docTick]
  )

  const safeIndex =
    matches.length > 0 ? Math.min(activeIndex, matches.length - 1) : 0

  const jumpToMatch = (index: number) => {
    if (matches.length === 0) return
    const target = matches[index]
    if (!target) return
    editor
      .chain()
      .setTextSelection({ from: target.from, to: target.to })
      .scrollIntoView()
      .run()
  }

  const handleNext = () => {
    if (matches.length === 0) return
    const nextIdx = (safeIndex + 1) % matches.length
    setActiveIndex(nextIdx)
    jumpToMatch(nextIdx)
  }

  const handlePrev = () => {
    if (matches.length === 0) return
    const prevIdx = (safeIndex - 1 + matches.length) % matches.length
    setActiveIndex(prevIdx)
    jumpToMatch(prevIdx)
  }

  const handleReplaceCurrent = () => {
    if (matches.length === 0) return
    const current = matches[safeIndex]
    if (!current) return
    editor
      .chain()
      .focus()
      .insertContentAt({ from: current.from, to: current.to }, replaceText)
      .run()
  }

  const handleReplaceAll = () => {
    if (matches.length === 0) return
    const tr = editor.state.tr
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i]
      tr.insertText(replaceText, m.from, m.to)
    }
    editor.view.dispatch(tr)
    setActiveIndex(0)
  }

  if (!open) return null

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2.5 shadow-sm">
      <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
        <Search className="size-3.5 text-muted-foreground shrink-0 ml-1" />
        <Input
          ref={searchInputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (e.shiftKey) handlePrev()
              else handleNext()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            }
          }}
          placeholder="Find in note..."
          className="h-7.5 text-xs"
        />
        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0 min-w-[44px] text-center">
          {matches.length > 0 ? `${safeIndex + 1}/${matches.length}` : '0/0'}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={handlePrev}
          disabled={matches.length === 0}
          title="Previous match (Shift+Enter)"
        >
          <ChevronUp className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={handleNext}
          disabled={matches.length === 0}
          title="Next match (Enter)"
        >
          <ChevronDown className="size-3.5" />
        </Button>
      </div>

      <Button
        type="button"
        variant={showReplace ? 'secondary' : 'ghost'}
        size="xs"
        onClick={() => setShowReplace((v) => !v)}
        className="gap-1 text-xs h-7.5"
      >
        <Replace className="size-3" />
        <span>Replace</span>
      </Button>

      {showReplace && (
        <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
          <Input
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleReplaceCurrent()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                onClose()
              }
            }}
            placeholder="Replace with..."
            className="h-7.5 text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleReplaceCurrent}
            disabled={matches.length === 0}
            className="h-7.5 text-xs shrink-0"
          >
            Replace
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleReplaceAll}
            disabled={matches.length === 0}
            className="h-7.5 text-xs shrink-0"
          >
            All
          </Button>
        </div>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={onClose}
        title="Close (Esc)"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}
