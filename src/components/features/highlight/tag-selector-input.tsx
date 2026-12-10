'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
import { Badge } from '@/src/components/ui/badge'
import { Tag as TagIcon, X, Plus } from 'lucide-react'

interface TagSelectorInputProps {
  id?: string
  label?: string
  placeholder?: string
  tags: string[]
  onTagsChange: (tags: string[]) => void
  availableTags?: string[]
  disabled?: boolean
}

export function TagSelectorInput({
  id = 'tags',
  label = 'Tags',
  placeholder = 'Add a tag...',
  tags,
  onTagsChange,
  availableTags = [],
  disabled = false,
}: TagSelectorInputProps) {
  const [tagInput, setTagInput] = useState('')

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      onTagsChange([...tags, trimmed])
      setTagInput('')
    }
  }

  const handleAddExistingTag = (tag: string) => {
    const trimmed = tag.trim().toLowerCase()
    if (trimmed && !tags.includes(trimmed)) {
      onTagsChange([...tags, trimmed])
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    onTagsChange(tags.filter((t) => t !== tagToRemove))
  }

  const unselectedExistingTags = availableTags.filter((t) => {
    const lower = t.toLowerCase()
    const notSelected = !tags.some((selected) => selected.toLowerCase() === lower)
    const matchesInput = !tagInput.trim() || lower.includes(tagInput.trim().toLowerCase())
    return notSelected && matchesInput
  })

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <TagIcon className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={id}
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddTag()
              }
            }}
            className="pl-8"
            placeholder={placeholder}
            disabled={disabled}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={handleAddTag}
          disabled={!tagInput.trim() || disabled}
        >
          Add
        </Button>
      </div>

      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="max-w-full gap-1 pr-1 text-xs"
            >
              <span className="truncate">#{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                disabled={disabled}
                className="shrink-0 rounded-full p-0.5 transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Existing tags options */}
      {unselectedExistingTags.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-medium text-muted-foreground">
            Existing tags (click to add):
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {unselectedExistingTags.map((existingTag) => (
              <button
                key={existingTag}
                type="button"
                disabled={disabled}
                onClick={() => handleAddExistingTag(existingTag)}
                className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md border border-dashed border-border bg-muted/30 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
              >
                <Plus className="size-3 shrink-0" />
                <span className="truncate">#{existingTag}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

