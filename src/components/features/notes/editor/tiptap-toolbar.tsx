'use client'

import * as React from 'react'
import { useState } from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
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
} from 'lucide-react'
import { cn } from 'cn'
import { HIGHLIGHT_COLORS, normalizeUrl } from './editor-constants'

interface TiptapToolbarProps {
  editor: Editor | null
  onOpenAiScan: () => void
  findOpen: boolean
  onToggleFind: () => void
  outlineOpen: boolean
  onToggleOutline: () => void
}

interface ToolbarButtonProps {
  onClick: () => void
  isActive?: boolean
  disabled?: boolean
  tooltip: string
  children: React.ReactNode
}

function ToolbarButton({
  onClick,
  isActive = false,
  disabled = false,
  tooltip,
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
            aria-pressed={isActive}
            className={cn(
              'size-7.5 rounded-md transition-all active:scale-95',
              isActive
                ? 'bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/50'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="text-xs">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

export function TiptapToolbar({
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
  }

  return (
    <TooltipProvider delay={150}>
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border bg-background/95 p-1.5 shadow-2xs backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-0.5">
          {/* Undo / Redo */}
          <ToolbarButton
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editorState.canUndo}
            tooltip="Undo (⌘Z)"
          >
            <Undo2 className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editorState.canRedo}
            tooltip="Redo (⌘⇧Z)"
          >
            <Redo2 className="size-3.5" />
          </ToolbarButton>

          <div className="mx-1 h-4 w-px bg-border" />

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

          <div className="mx-1 h-4 w-px bg-border" />

          {/* Inline Marks */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            isActive={editorState.isBold}
            tooltip="Bold (⌘B)"
          >
            <Bold className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            isActive={editorState.isItalic}
            tooltip="Italic (⌘I)"
          >
            <Italic className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            isActive={editorState.isUnderline}
            tooltip="Underline (⌘U)"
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
                        className={cn(
                          'size-7.5 rounded-md transition-all active:scale-95',
                          editorState.isHighlight
                            ? 'bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/50'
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
                        className={cn(
                          'size-7.5 rounded-md transition-all active:scale-95',
                          editorState.isLink
                            ? 'bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/50'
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
                  }}
                  placeholder="https://example.com"
                  className="flex-1 rounded-md border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  autoFocus
                />
                <Button
                  type="button"
                  size="xs"
                  onClick={() => {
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
                  }}
                >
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

          <div className="mx-1 h-4 w-px bg-border" />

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

          <div className="mx-1 h-4 w-px bg-border" />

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
                        className={cn(
                          'size-7.5 rounded-md transition-all active:scale-95',
                          editorState.isTable
                            ? 'bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/50'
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
              <DropdownMenuItem
                onClick={() => {
                  setCustomTableError(null)
                  setCustomTableOpen(true)
                }}
              >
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
                        className={cn(
                          'size-7.5 rounded-md transition-all active:scale-95',
                          editorState.isColumns
                            ? 'bg-primary text-primary-foreground shadow-2xs ring-1 ring-primary/50'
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

          <div className="mx-1 h-4 w-px bg-border" />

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

          <div className="mx-1 h-4 w-px bg-border" />

          {/* Find & Replace / Outline */}
          <ToolbarButton
            onClick={onToggleFind}
            isActive={findOpen}
            tooltip="Find & Replace (⌘F)"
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
          className="gap-1.5 font-medium"
        >
          <Sparkles className="size-3.5" />
          <span>AI Scan PDF / Image</span>
        </Button>
      </div>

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
