'use client'

import * as React from 'react'
import { useState } from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
import { Separator } from '@/src/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/src/components/ui/popover'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/src/components/ui/tooltip'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListTodo,
  Highlighter,
  Quote,
  Code,
  Minus,
  Undo2,
  Redo2,
  Sparkles,
  Table as TableIcon,
  Columns2,
  Columns3,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Combine,
  SplitSquareHorizontal,
  Link as LinkIcon,
  Unlink,
  Eraser,
  Search,
  ListTree,
  CornerDownLeft,
  X,
} from 'lucide-react'
import { cn } from 'cn'
import { HIGHLIGHT_COLORS, normalizeUrl } from './editor-constants'

export interface TiptapToolbarProps {
  variant?: 'desktop' | 'mobile' | 'both'
  editor: Editor | null
  onOpenAiScan: () => void
  findOpen: boolean
  onToggleFind: () => void
  outlineOpen: boolean
  onToggleOutline: () => void
}

type MobileSubBarType = 'highlight' | 'link' | 'table' | 'columns' | null

interface ToolbarButtonProps {
  onClick: () => void
  isActive?: boolean
  disabled?: boolean
  tooltip: string
  shortcut?: string
  children: React.ReactNode
}

function ToolbarButton({
  onClick,
  isActive = false,
  disabled = false,
  tooltip,
  shortcut,
  children,
}: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={isActive ? 'default' : 'ghost'}
            size="icon-xs"
            onMouseDown={(e) => {
              // Prevent button click from stealing focus/selection from the Tiptap editor
              e.preventDefault()
            }}
            onClick={onClick}
            disabled={disabled}
            aria-label={tooltip}
            aria-pressed={isActive}
            className={cn(
              'size-7.5 rounded-md active:scale-95 transition-all duration-100 ease-out select-none',
              isActive
                ? 'bg-primary text-primary-foreground shadow-xs font-semibold ring-1 ring-primary/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="text-xs flex items-center gap-1.5">
        <span className="font-medium">{tooltip}</span>
        {shortcut && (
          <kbd className="rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[11px] font-mono font-bold shadow-xs">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  )
}

interface MobileToolbarButtonProps {
  onClick: () => void
  isActive?: boolean
  disabled?: boolean
  title: string
  className?: string
  children: React.ReactNode
}

function MobileToolbarButton({
  onClick,
  isActive = false,
  disabled = false,
  title,
  className,
  children,
}: MobileToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant={isActive ? 'default' : 'ghost'}
      size="icon"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={isActive}
      className={cn(
        'size-9 rounded-xl shrink-0 active:scale-95 transition-all duration-100 ease-out select-none',
        isActive && 'shadow-xs ring-1 ring-primary/30',
        className
      )}
    >
      {children}
    </Button>
  )
}

export function TiptapToolbar({
  variant = 'both',
  editor,
  onOpenAiScan,
  findOpen,
  onToggleFind,
  outlineOpen,
  onToggleOutline,
}: TiptapToolbarProps) {
  const [customTableOpen, setCustomTableOpen] = useState(false)
  const [customRowsInput, setCustomRowsInput] = useState('4')
  const [customColsInput, setCustomColsInput] = useState('4')
  const [customTableError, setCustomTableError] = useState<string | null>(null)
  const [highlightOpen, setHighlightOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [mobileSubBar, setMobileSubBar] = useState<MobileSubBarType>(null)

  const editorState = useEditorState({
    editor,
    selector: (ctx) => {
      const ed = ctx.editor
      if (!ed) {
        return {
          canUndo: false,
          canRedo: false,
          isH1: false,
          isH2: false,
          isH3: false,
          isBold: false,
          isItalic: false,
          isUnderline: false,
          isStrike: false,
          isHighlight: false,
          highlightColor: '',
          isLink: false,
          linkHref: '',
          isBulletList: false,
          isOrderedList: false,
          isTaskList: false,
          isBlockquote: false,
          isCodeBlock: false,
          isTable: false,
          tableColCount: 0,
          isColumns: false,
        }
      }
      let colCount = 0
      if (ed.isActive('table')) {
        const { $from } = ed.state.selection
        for (let d = $from.depth; d > 0; d--) {
          const node = $from.node(d)
          if (node.type.name === 'table') {
            colCount = node.firstChild ? node.firstChild.childCount : 0
            break
          }
        }
      }

      return {
        canUndo: ed.can().chain().focus().undo().run(),
        canRedo: ed.can().chain().focus().redo().run(),
        isH1: ed.isActive('heading', { level: 1 }),
        isH2: ed.isActive('heading', { level: 2 }),
        isH3: ed.isActive('heading', { level: 3 }),
        isBold: ed.isActive('bold'),
        isItalic: ed.isActive('italic'),
        isUnderline: ed.isActive('underline'),
        isStrike: ed.isActive('strike'),
        isHighlight: ed.isActive('highlight'),
        highlightColor: (ed.getAttributes('highlight')?.color as string) || '',
        isLink: ed.isActive('link'),
        linkHref: (ed.getAttributes('link')?.href as string) || '',
        isBulletList: ed.isActive('bulletList'),
        isOrderedList: ed.isActive('orderedList'),
        isTaskList: ed.isActive('taskList'),
        isBlockquote: ed.isActive('blockquote'),
        isCodeBlock: ed.isActive('codeBlock'),
        isTable: ed.isActive('table'),
        tableColCount: colCount,
        isColumns: ed.isActive('columnBlock'),
      }
    },
  })

  if (!editor || !editorState) return null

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
    setMobileSubBar(null)
  }

  const openCustomTableModal = () => {
    setCustomTableError(null)
    setCustomTableOpen(true)
  }

  const handleInsertCustomTable = () => {
    const rows = parseInt(customRowsInput, 10)
    const cols = parseInt(customColsInput, 10)

    if (isNaN(rows) || rows < 1) {
      setCustomTableError('Please enter at least 1 row.')
      return
    }
    if (isNaN(cols) || cols < 1 || cols > 10) {
      setCustomTableError('Columns must be between 1 and 10.')
      return
    }

    setCustomTableError(null)
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run()
    setCustomTableOpen(false)
    setMobileSubBar(null)
  }

  const toggleMobileSubBar = (bar: Exclude<MobileSubBarType, null>) => {
    if (bar === 'link') {
      setLinkUrl(editorState.linkHref)
    }
    setMobileSubBar((prev) => (prev === bar ? null : bar))
  }

  const showDesktop = variant === 'desktop' || variant === 'both'
  const showMobile = variant === 'mobile' || variant === 'both'

  return (
    <TooltipProvider delay={150}>
      {/* Desktop Top-Docked Single-Row Toolbar (xl+) */}
      {showDesktop && (
        <div className="hidden xl:flex flex-nowrap items-center justify-between gap-2 rounded-xl border bg-background/95 p-1.5 px-2 shadow-sm backdrop-blur-md overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex flex-nowrap items-center gap-0.5 shrink-0">
            {/* Undo / Redo */}
            <ToolbarButton
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editorState.canUndo}
              tooltip="Undo"
              shortcut="⌘Z"
            >
              <Undo2 className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editorState.canRedo}
              tooltip="Redo"
              shortcut="⌘⇧Z"
            >
              <Redo2 className="size-3.5" />
            </ToolbarButton>

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Headings */}
            <ToolbarButton
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 1 }).run()
              }
              isActive={editorState.isH1}
              tooltip="Heading 1"
            >
              <Heading1 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              isActive={editorState.isH2}
              tooltip="Heading 2"
            >
              <Heading2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
              isActive={editorState.isH3}
              tooltip="Heading 3"
            >
              <Heading3 className="size-4" />
            </ToolbarButton>

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Inline Marks */}
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBold().run()}
              isActive={editorState.isBold}
              tooltip="Bold"
              shortcut="⌘B"
            >
              <Bold className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleItalic().run()}
              isActive={editorState.isItalic}
              tooltip="Italic"
              shortcut="⌘I"
            >
              <Italic className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              isActive={editorState.isUnderline}
              tooltip="Underline"
              shortcut="⌘U"
            >
              <UnderlineIcon className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleStrike().run()}
              isActive={editorState.isStrike}
              tooltip="Strikethrough"
            >
              <Strikethrough className="size-3.5" />
            </ToolbarButton>

            {/* Multi-Color Highlight */}
            <Popover open={highlightOpen} onOpenChange={setHighlightOpen}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
                          variant={editorState.isHighlight ? 'default' : 'ghost'}
                          size="icon-xs"
                          onMouseDown={(e) => e.preventDefault()}
                          aria-label="Highlight Text"
                          className={cn(
                            'size-7.5 rounded-md active:scale-95 transition-all duration-100 ease-out select-none',
                            editorState.isHighlight
                              ? 'bg-primary text-primary-foreground shadow-xs font-semibold ring-1 ring-primary/30'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          )}
                        />
                      }
                    />
                  }
                >
                  <Highlighter className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                  Highlight Text
                </TooltipContent>
              </Tooltip>
              <PopoverContent align="start" sideOffset={6} className="w-auto p-2">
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
                        editorState.highlightColor === opt.color &&
                          'ring-2 ring-primary ring-offset-1'
                      )}
                    />
                  ))}
                  {editorState.isHighlight && (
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

            {/* Link */}
            <Popover
              open={linkOpen}
              onOpenChange={(open) => {
                setLinkOpen(open)
                if (open) setLinkUrl(editorState.linkHref)
              }}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
                          variant={editorState.isLink ? 'default' : 'ghost'}
                          size="icon-xs"
                          onMouseDown={(e) => e.preventDefault()}
                          aria-label="Insert Link"
                          className={cn(
                            'size-7.5 rounded-md active:scale-95 transition-all duration-100 ease-out select-none',
                            editorState.isLink
                              ? 'bg-primary text-primary-foreground shadow-xs font-semibold ring-1 ring-primary/30'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          )}
                        />
                      }
                    />
                  }
                >
                  <LinkIcon className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                  Insert Link
                </TooltipContent>
              </Tooltip>
              <PopoverContent align="start" sideOffset={6} className="w-64 p-2.5 space-y-2">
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
                {editorState.isLink && (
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

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Lists */}
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              isActive={editorState.isBulletList}
              tooltip="Bullet List"
            >
              <List className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              isActive={editorState.isOrderedList}
              tooltip="Numbered List"
            >
              <ListOrdered className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              isActive={editorState.isTaskList}
              tooltip="Task Checklist"
            >
              <ListTodo className="size-4" />
            </ToolbarButton>

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Table Menu */}
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant={editorState.isTable ? 'default' : 'ghost'}
                          size="icon-xs"
                          onMouseDown={(e) => e.preventDefault()}
                          aria-label="Table Options"
                          className={cn(
                            'size-7.5 rounded-md active:scale-95 transition-all duration-100 ease-out select-none',
                            editorState.isTable
                              ? 'bg-primary text-primary-foreground shadow-xs font-semibold ring-1 ring-primary/30'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          )}
                        />
                      }
                    />
                  }
                >
                  <TableIcon className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                  Table Options
                </TooltipContent>
              </Tooltip>

              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem
                  onClick={() =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 2, cols: 2, withHeaderRow: true })
                      .run()
                  }
                >
                  <Plus className="mr-2 size-4 text-primary" />
                  <span>Insert 2×2 Table</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  }
                >
                  <Plus className="mr-2 size-4 text-primary" />
                  <span>Insert 3×3 Table</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={openCustomTableModal}>
                  <TableIcon className="mr-2 size-4 text-primary" />
                  <span>Insert Custom Table...</span>
                </DropdownMenuItem>

                {editorState.isTable && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={editorState.tableColCount >= 10}
                      onClick={() => {
                        if (editorState.tableColCount < 10) {
                          editor.chain().focus().addColumnBefore().run()
                        }
                      }}
                    >
                      <ArrowLeft className="mr-2 size-4" />
                      <span>
                        Add Column Before
                        {editorState.tableColCount >= 10 ? ' (Max 10)' : ''}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={editorState.tableColCount >= 10}
                      onClick={() => {
                        if (editorState.tableColCount < 10) {
                          editor.chain().focus().addColumnAfter().run()
                        }
                      }}
                    >
                      <ArrowRight className="mr-2 size-4" />
                      <span>
                        Add Column After
                        {editorState.tableColCount >= 10 ? ' (Max 10)' : ''}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().deleteColumn().run()}
                    >
                      <Trash2 className="mr-2 size-4 text-destructive" />
                      <span>Delete Column</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().addRowBefore().run()}
                    >
                      <ArrowUp className="mr-2 size-4" />
                      <span>Add Row Above</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().addRowAfter().run()}
                    >
                      <ArrowDown className="mr-2 size-4" />
                      <span>Add Row Below</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().deleteRow().run()}
                    >
                      <Trash2 className="mr-2 size-4 text-destructive" />
                      <span>Delete Row</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().mergeCells().run()}
                    >
                      <Combine className="mr-2 size-4" />
                      <span>Merge Cells</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => editor.chain().focus().splitCell().run()}
                    >
                      <SplitSquareHorizontal className="mr-2 size-4" />
                      <span>Split Cell</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => editor.chain().focus().deleteTable().run()}
                    >
                      <Trash2 className="mr-2 size-4 text-destructive" />
                      <span>Delete Table</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Multi-Column Layout Menu */}
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant={editorState.isColumns ? 'default' : 'ghost'}
                          size="icon-xs"
                          onMouseDown={(e) => e.preventDefault()}
                          aria-label="Multi-Column Layout"
                          className={cn(
                            'size-7.5 rounded-md active:scale-95 transition-all duration-100 ease-out select-none',
                            editorState.isColumns
                              ? 'bg-primary text-primary-foreground shadow-xs font-semibold ring-1 ring-primary/30'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          )}
                        />
                      }
                    />
                  }
                >
                  <Columns2 className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="text-xs">
                  Multi-Column Layout
                </TooltipContent>
              </Tooltip>

              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem
                  onClick={() => editor.chain().focus().insertColumns(2).run()}
                >
                  <Columns2 className="mr-2 size-4 text-primary" />
                  <span>Insert 2 Columns</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => editor.chain().focus().insertColumns(3).run()}
                >
                  <Columns3 className="mr-2 size-4 text-primary" />
                  <span>Insert 3 Columns</span>
                </DropdownMenuItem>

                {editorState.isColumns && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() =>
                        editor.chain().focus().addColumnBlockItem().run()
                      }
                    >
                      <Plus className="mr-2 size-4" />
                      <span>Add Another Column</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        editor.chain().focus().exitColumns().run()
                      }
                    >
                      <CornerDownLeft className="mr-2 size-4" />
                      <span>Exit Columns Below</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() =>
                        editor.chain().focus().deleteColumns().run()
                      }
                    >
                      <Trash2 className="mr-2 size-4 text-destructive" />
                      <span>Delete Columns Block</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Blocks */}
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              isActive={editorState.isBlockquote}
              tooltip="Blockquote"
            >
              <Quote className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              isActive={editorState.isCodeBlock}
              tooltip="Code Block"
            >
              <Code className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              tooltip="Horizontal Divider"
            >
              <Minus className="size-3.5" />
            </ToolbarButton>

            <Separator orientation="vertical" className="mx-1.5 h-5 shrink-0" />

            {/* Find & Replace / Outline */}
            <ToolbarButton
              onClick={onToggleFind}
              isActive={findOpen}
              tooltip="Find & Replace"
              shortcut="⌘F"
            >
              <Search className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              onClick={onToggleOutline}
              isActive={outlineOpen}
              tooltip="Document Outline"
            >
              <ListTree className="size-3.5" />
            </ToolbarButton>
          </div>

          {/* AI Scan Trigger Button inside Toolbar */}
          <Button
            type="button"
            variant="default"
            size="xs"
            onClick={onOpenAiScan}
            className="gap-1.5 font-medium shrink-0 active:scale-95 transition-all duration-100 ease-out"
          >
            <Sparkles className="size-3.5" />
            <span>AI Scan PDF / Image</span>
          </Button>
        </div>
      )}

      {/* Mobile Bottom-Docked Toolbar (< xl) with Inline Sub-Bar */}
      {showMobile && (
        <div
          className="flex xl:hidden w-full shrink-0 flex-col items-center gap-1.5 border-t bg-background/95 p-2 shadow-sm backdrop-blur-md pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {/* Contextual Inline Sub-Bar above the mobile bar */}
          {mobileSubBar && (
            <div className="flex items-center gap-1.5 max-w-full overflow-x-auto rounded-full border bg-background/95 px-3 py-1.5 shadow-xs backdrop-blur-md transition-all animate-in fade-in [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {mobileSubBar === 'highlight' && (
                <>
                  <div className="flex items-center gap-2">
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
                          setMobileSubBar(null)
                        }}
                        title={opt.label}
                        className={cn(
                          'size-6.5 rounded-full border transition-transform duration-100 ease-out active:scale-90 shrink-0',
                          opt.swatchClass,
                          editorState.highlightColor === opt.color &&
                            'ring-2 ring-primary ring-offset-2 ring-offset-background scale-105'
                        )}
                      />
                    ))}
                  </div>
                  {editorState.isHighlight && (
                    <>
                      <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().unsetHighlight().run()
                          setMobileSubBar(null)
                        }}
                        className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground shrink-0"
                      >
                        <Eraser className="size-3" />
                        <span>Clear</span>
                      </Button>
                    </>
                  )}
                </>
              )}

              {mobileSubBar === 'link' && (
                <div className="flex items-center gap-1.5">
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
                    className="w-44 sm:w-56 rounded-full border bg-background px-3 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  <Button
                    type="button"
                    size="xs"
                    onClick={applyLink}
                    className="h-7 rounded-full px-3 text-xs shrink-0"
                  >
                    Apply
                  </Button>
                  {editorState.isLink && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        editor.chain().focus().unsetLink().run()
                        setMobileSubBar(null)
                      }}
                      title="Remove link"
                      className="size-7 rounded-full text-destructive hover:text-destructive shrink-0"
                    >
                      <Unlink className="size-3.5" />
                    </Button>
                  )}
                </div>
              )}

              {mobileSubBar === 'table' && (
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 2, cols: 2, withHeaderRow: true })
                        .run()
                      setMobileSubBar(null)
                    }}
                    className="h-7 rounded-full px-2.5 text-xs shrink-0"
                  >
                    2×2
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                        .run()
                      setMobileSubBar(null)
                    }}
                    className="h-7 rounded-full px-2.5 text-xs shrink-0"
                  >
                    3×3
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={openCustomTableModal}
                    className="h-7 rounded-full px-2.5 text-xs shrink-0"
                  >
                    Custom
                  </Button>

                  {editorState.isTable && (
                    <>
                      <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={editorState.tableColCount >= 10}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().addColumnBefore().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <ArrowLeft className="size-3" />
                        <span>Col</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        disabled={editorState.tableColCount >= 10}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().addColumnAfter().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <ArrowRight className="size-3" />
                        <span>Col</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().deleteColumn().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs text-destructive shrink-0"
                      >
                        <Trash2 className="size-3" />
                        <span>Col</span>
                      </Button>

                      <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().addRowBefore().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <ArrowUp className="size-3" />
                        <span>Row</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().addRowAfter().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <ArrowDown className="size-3" />
                        <span>Row</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().deleteRow().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs text-destructive shrink-0"
                      >
                        <Trash2 className="size-3" />
                        <span>Row</span>
                      </Button>

                      <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().mergeCells().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <Combine className="size-3" />
                        <span>Merge</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().splitCell().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <SplitSquareHorizontal className="size-3" />
                        <span>Split</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().deleteTable().run()
                          setMobileSubBar(null)
                        }}
                        className="h-7 gap-1 rounded-full px-2 text-xs text-destructive shrink-0"
                      >
                        <Trash2 className="size-3" />
                        <span>Delete</span>
                      </Button>
                    </>
                  )}
                </div>
              )}

              {mobileSubBar === 'columns' && (
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor.chain().focus().insertColumns(2).run()
                      setMobileSubBar(null)
                    }}
                    className="h-7 gap-1 rounded-full px-2.5 text-xs shrink-0"
                  >
                    <Columns2 className="size-3 text-primary" />
                    <span>2 Cols</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      editor.chain().focus().insertColumns(3).run()
                      setMobileSubBar(null)
                    }}
                    className="h-7 gap-1 rounded-full px-2.5 text-xs shrink-0"
                  >
                    <Columns3 className="size-3 text-primary" />
                    <span>3 Cols</span>
                  </Button>

                  {editorState.isColumns && (
                    <>
                      <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => editor.chain().focus().addColumnBlockItem().run()}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <Plus className="size-3" />
                        <span>Add</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().exitColumns().run()
                          setMobileSubBar(null)
                        }}
                        className="h-7 gap-1 rounded-full px-2 text-xs shrink-0"
                      >
                        <CornerDownLeft className="size-3" />
                        <span>Exit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().deleteColumns().run()
                          setMobileSubBar(null)
                        }}
                        className="h-7 gap-1 rounded-full px-2 text-xs text-destructive shrink-0"
                      >
                        <Trash2 className="size-3" />
                        <span>Delete</span>
                      </Button>
                    </>
                  )}
                </div>
              )}

              <Separator orientation="vertical" className="h-4 mx-0.5 shrink-0" />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setMobileSubBar(null)}
                aria-label="Close options"
                className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground shrink-0"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* Primary Docked Bottom Bar (Horizontally scrollable for small screens) */}
          <div className="flex items-center justify-start w-full max-w-full overflow-x-auto gap-1 rounded-xl border bg-card p-1.5 px-2 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <MobileToolbarButton
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editorState.canUndo}
              title="Undo"
            >
              <Undo2 className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editorState.canRedo}
              title="Redo"
            >
              <Redo2 className="size-4" />
            </MobileToolbarButton>

            <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              isActive={editorState.isH1}
              title="Heading 1"
            >
              <Heading1 className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              isActive={editorState.isH2}
              title="Heading 2"
            >
              <Heading2 className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              isActive={editorState.isH3}
              title="Heading 3"
            >
              <Heading3 className="size-4" />
            </MobileToolbarButton>

            <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleBold().run()}
              isActive={editorState.isBold}
              title="Bold"
            >
              <Bold className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleItalic().run()}
              isActive={editorState.isItalic}
              title="Italic"
            >
              <Italic className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              isActive={editorState.isUnderline}
              title="Underline"
            >
              <UnderlineIcon className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleStrike().run()}
              isActive={editorState.isStrike}
              title="Strikethrough"
            >
              <Strikethrough className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => toggleMobileSubBar('highlight')}
              isActive={editorState.isHighlight || mobileSubBar === 'highlight'}
              title="Highlight Text"
            >
              <Highlighter className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => toggleMobileSubBar('link')}
              isActive={editorState.isLink || mobileSubBar === 'link'}
              title="Insert Link"
            >
              <LinkIcon className="size-4" />
            </MobileToolbarButton>

            <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              isActive={editorState.isBulletList}
              title="Bullet List"
            >
              <List className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              isActive={editorState.isOrderedList}
              title="Numbered List"
            >
              <ListOrdered className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              isActive={editorState.isTaskList}
              title="Task Checklist"
            >
              <ListTodo className="size-4" />
            </MobileToolbarButton>

            <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

            <MobileToolbarButton
              onClick={() => toggleMobileSubBar('table')}
              isActive={editorState.isTable || mobileSubBar === 'table'}
              title="Table Options"
            >
              <TableIcon className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => toggleMobileSubBar('columns')}
              isActive={editorState.isColumns || mobileSubBar === 'columns'}
              title="Multi-Column Layout"
            >
              <Columns2 className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              isActive={editorState.isBlockquote}
              title="Blockquote"
            >
              <Quote className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              isActive={editorState.isCodeBlock}
              title="Code Block"
            >
              <Code className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              title="Horizontal Divider"
            >
              <Minus className="size-4" />
            </MobileToolbarButton>

            <Separator orientation="vertical" className="h-5 mx-0.5 shrink-0" />

            <MobileToolbarButton
              onClick={onToggleFind}
              isActive={findOpen}
              title="Find & Replace"
            >
              <Search className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={onToggleOutline}
              isActive={outlineOpen}
              title="Document Outline"
            >
              <ListTree className="size-4" />
            </MobileToolbarButton>
            <MobileToolbarButton
              onClick={onOpenAiScan}
              isActive
              title="AI Scan PDF / Image"
              className="ml-0.5"
            >
              <Sparkles className="size-4" />
            </MobileToolbarButton>
          </div>
        </div>
      )}

      {/* Custom Table Size Dialog */}
      <Dialog open={customTableOpen} onOpenChange={setCustomTableOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TableIcon className="size-4 text-primary" />
              <span>Insert Custom Table</span>
            </DialogTitle>
            <DialogDescription>
              Choose how many rows and columns your table should have (up to 10 columns, unlimited rows).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {customTableError && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive">
                {customTableError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="custom-table-rows">Rows</Label>
                <Input
                  id="custom-table-rows"
                  type="number"
                  min={1}
                  value={customRowsInput}
                  onChange={(e) => setCustomRowsInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleInsertCustomTable()
                    }
                  }}
                  placeholder="e.g. 5"
                  autoFocus
                />
                <span className="text-[11px] text-muted-foreground">
                  1 or more rows
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custom-table-cols">Columns (Max 10)</Label>
                <Input
                  id="custom-table-cols"
                  type="number"
                  min={1}
                  max={10}
                  value={customColsInput}
                  onChange={(e) => {
                    const val = e.target.value
                    const num = parseInt(val, 10)
                    if (!isNaN(num) && num > 10) {
                      setCustomColsInput('10')
                    } else {
                      setCustomColsInput(val)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleInsertCustomTable()
                    }
                  }}
                  placeholder="1 - 10"
                />
                <span className="text-[11px] text-muted-foreground">
                  Max 10 columns
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCustomTableOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleInsertCustomTable}>
              Insert Table
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}
