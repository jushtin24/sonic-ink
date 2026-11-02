# Highlight Feature — Developer Documentation

This document explains the architecture, folder organization, and individual file responsibilities for the **Sonic Ink Highlight** feature (sound-reactive PDF highlighting, pen drawing, text notes, and PDF export).

---

## 1. Directory Structure Overview

The Highlight feature is split into two primary concerns inside `src/components/features/highlight/`:
1. **Main Document Library (`/highlight`)** — Files located at the root of `src/components/features/highlight/` handle listing, searching, filtering by tags, uploading, renaming, and deleting PDF documents.
2. **PDF Viewer & Annotator (`/highlight/[fileId]`)** — Files inside `src/components/features/highlight/annotator/` handle rendering PDFs with `pdfjs-dist`, text-snap and freehand highlighting, pen drawing, sound effects, pinch-to-zoom, and exporting baked PDFs with `pdf-lib`.

```text
src/
├── app/
│   ├── actions/
│   │   └── highlight.ts                             # Server actions for Supabase DB & Storage
│   └── (authenticated)/highlight/
│       ├── page.tsx                                 # Server page for /highlight (Document Library)
│       └── [fileId]/page.tsx                        # Server page for /highlight/[fileId] (PDF Annotator)
├── types/
│   └── highlight.ts                                 # Shared TypeScript interfaces & sound maps
└── components/features/highlight/
    ├── README.md                                    # This developer guide
    ├── document-list.tsx                            # Library grid, search input & tag filter bar
    ├── document-card.tsx                            # Individual document card, menu & delete modal
    ├── upload-dialog.tsx                            # PDF upload modal (direct 40MB storage + fallback)
    ├── edit-document-dialog.tsx                     # Rename & tag editor modal
    ├── tag-selector-input.tsx                       # Reusable tag input, badges & existing-tags picker
    │
    └── annotator/                                   # Individual PDF Viewer & Annotator (/highlight/[fileId])
        ├── pdf-annotator.tsx                        # Top-level orchestrator for the PDF Annotator view
        ├── pdf-viewport.tsx                         # Scrollable PDF container, text-layer CSS & states
        ├── pdf-page-view.tsx                        # Single PDF page canvas, text layer, stroke canvas & inline draggable notes
        ├── annotator-header.tsx                     # Top bar: Back guard, rename, Volume slider, Save/Download/Delete & mobile menu
        ├── annotator-dialogs.tsx                    # Unsaved Changes modal & Delete modal
        ├── use-pdf-document.ts                      # Hook: PDF.js loading, worker setup, pagination & view mode
        ├── use-pinch-zoom.ts                        # Hook: 2-finger touch pinch-to-zoom & Fit-to-Width
        ├── use-pdf-drawing.ts                       # Hook: Freehand drawing, eraser, undo/redo & annotations state
        ├── use-text-selection-highlight.ts          # Hook: DOM text-selection snapping into highlight rects
        ├── sound-manager.ts                         # Web Audio API & HTML5 Audio fallback sound engine
        ├── pdf-export.ts                            # pdf-lib 2x resolution annotation baking & Web Share export
        ├── annotator-utils.ts                       # mergeLineRects, drawStrokesOnCanvas & color constants
        └── toolbar/
            ├── annotator-toolbar.tsx                # Toolbar wrapper (variant: desktop | mobile | both) & shared props
            ├── desktop-toolbar.tsx                  # Desktop docked top toolbar (xl and up)
            ├── desktop-tool-options.tsx             # Desktop active tool options (colors with sound preview, modes, sizes)
            ├── mobile-toolbar.tsx                   # Mobile docked bottom toolbar (< xl)
            └── mobile-tool-options.tsx              # Mobile options pill above bottom toolbar
```

---

## 2. Routes, Types & Server Actions

### `src/app/(authenticated)/highlight/page.tsx`
- **Role:** Server Component for the `/highlight` route.
- **What it does:** Fetches the authenticated user's `highlight_documents` from Supabase ordered by `updated_at`, extracts the initial sorted list of unique tags, and renders `<DocumentList />`.

### `src/app/(authenticated)/highlight/[fileId]/page.tsx`
- **Role:** Server Component for the `/highlight/[fileId]` route.
- **What it does:** Fetches a single `HighlightDocument` and a 2-hour Supabase Storage `signedUrl` via `getHighlightDocumentById(fileId)`. Redirects or returns `notFound()` if invalid, and renders `<PdfAnnotator />`.

### `src/types/highlight.ts`
- **Role:** Central TypeScript definitions and audio-color mapping constants.
- **Key Exports:**
  - `HighlightDocument`: Database record shape (`id`, `user_id`, `title`, `file_path`, `file_size`, `tags`, `annotations`, timestamps).
  - `PageAnnotations`, `DrawingStroke`, `TextAnnotation`, `TextNoteStyle`, `Point`: Data structures stored in the `annotations` JSONB column.
  - `ToolType` (`'select' | 'highlighter' | 'pen' | 'text' | 'eraser'`), `HighlighterColor` (`'yellow' | 'blue' | 'red' | 'green'`), `HighlighterMode` (`'text' | 'freehand'`).
  - `HIGHLIGHTER_SOUND_MAP` & `PEN_SOUND`: Maps each highlighter color and pen tool to its corresponding Minecraft sound effect in `/public/soundEffects/` and hex color.

### `src/app/actions/highlight.ts`
- **Role:** Next.js Server Actions for Supabase database and storage operations.
- **Key Exports:**
  - `getHighlightDocuments` & `getAllUserTags`: Queries user documents and unique tags.
  - `getHighlightDocumentById`: Fetches a document row and generates a 2-hour signed URL from the `highlight_documents` storage bucket.
  - `createHighlightDocumentRecord`: Inserts the database row after a client-side direct storage upload.
  - `uploadHighlightDocument`: Server-side upload fallback for files `<= 4.5MB`.
  - `updateHighlightDocument`: Updates `title` and/or `tags`.
  - `saveDocumentAnnotations`: Persists the `PageAnnotations[]` array to the database.
  - `deleteHighlightDocument`: Removes both the PDF file from Supabase Storage and the record from `highlight_documents`.

---

## 3. Main Document Library Components (`src/components/features/highlight/`)

### `document-list.tsx`
- **Role:** Main client view for `/highlight`.
- **What it does:** Manages client-side document state, search query filtering by title, tag filtering (`#tag` pills), empty states (no documents uploaded vs. no search matches), and opens `<UploadDialog />`.

### `document-card.tsx`
- **Role:** Displays a single PDF document card in the library grid.
- **What it does:** Shows document title, formatted date, file size, clickable `#tag` badges, total annotation count (`strokes + texts`), and a `DropdownMenu` to trigger `<EditDocumentDialog />` or the Delete confirmation dialog.

### `upload-dialog.tsx`
- **Role:** Modal dialog for uploading new PDF files (up to 40MB).
- **What it does:**
  - Provides a drag-and-drop PDF dropzone with file type and 40MB size validation.
  - Auto-populates the document title from the filename.
  - Uploads directly from the browser to Supabase Storage (`highlight_documents` bucket) to bypass serverless payload limits, falling back to `uploadHighlightDocument` for small files if needed, then calls `createHighlightDocumentRecord` and navigates to `/highlight/[id]`.

### `edit-document-dialog.tsx`
- **Role:** Modal dialog for renaming an existing PDF and editing its tags.
- **What it does:** Renders `EditDocumentForm` (keyed by `document.id` so form state resets cleanly when switching documents) and calls `updateHighlightDocument`.

### `tag-selector-input.tsx`
- **Role:** Shared tag management input component used by both `upload-dialog.tsx` and `edit-document-dialog.tsx`.
- **What it does:** Handles adding normalized lowercase tags via `Enter` or the `Add` button, removing selected `#tag` badges, and picking from a filtered list of existing user tags.

---

## 4. PDF Viewer & Annotator (`src/components/features/highlight/annotator/`)

### `pdf-annotator.tsx`
- **Role:** Top-level orchestrator component for `/highlight/[fileId]`.
- **What it does:**
  - Connects tool states (`currentTool`, `highlighterColor`, `highlighterMode`, `penColor`, `penWidth`, `textSize`, `textColor`, and `isMuted` / `volume` initialized from `soundManager`), custom hooks (`usePdfDocument`, `usePdfDrawing`), `beforeunload` dirty state protection, text note creation/editing handlers, and server actions (`saveDocumentAnnotations`, `updateHighlightDocument`, `deleteHighlightDocument`).
  - Preloads sounds on mount and attaches capture-phase `pointerdown` and `keydown` listeners to unlock Web Audio on first user interaction.
  - Triggers instant one-shot sound previews when switching to the `highlighter` or `pen` tools or changing highlighter/pen colors (`handleToolChange`, `handleHighlighterColorChange`, `handlePenColorChange`).
  - Registers global keyboard shortcuts (`V`/`1` Pan, `H`/`2` Highlighter, `P`/`3` Pen, `T`/`4` Text, `E`/`5` Eraser, `⌘Z`/`Ctrl+Z` Undo, `⌘⇧Z`/`Ctrl+Y` Redo, and `⌘S`/`Ctrl+S` Save).
  - Renders `<AnnotatorHeader />`, top-docked `<AnnotatorToolbar variant="desktop" />` (`xl+`), `<PdfViewport />`, bottom-docked `<AnnotatorToolbar variant="mobile" />` (`< xl`), and `<AnnotatorDialogs />`.

### `pdf-viewport.tsx`
- **Role:** Scrollable viewport housing the rendered PDF pages.
- **What it does:** Injects scoped `.pdf-text-layer` CSS rules (ensuring transparent selectable text with custom highlight color), displays loading/error states, wraps pages in `pagesWrapperRef` for smooth pinch-zoom scaling, and renders either all pages (`continuous` mode) or only `currentPage` (`single` mode) via `<PdfPageView />`.

### `pdf-page-view.tsx`
- **Role:** Renders a single PDF page and its interactive annotation layers.
- **What it does:**
  - Stacks 4 aligned layers inside a page container:
    1. **Base PDF Canvas (`pdfCanvasRef`)** — Renders the vector PDF page via `page.render()`.
    2. **PDF.js Text Layer (`textLayerRef`)** — Renders selectable text spans via `pdfjsLib.TextLayer` when Highlighter is in `Snap Text` mode.
    3. **Annotation Canvas (`annotCanvasRef`)** — Captures pointer events for freehand highlighting, pen strokes, text note placement, and erasing; redraws saved strokes via `drawStrokesOnCanvas`.
    4. **Placed Text Notes & Inline Editor Overlay** — Renders draggable, style-toggleable (`pill` vs `plain`) badges for each `TextAnnotation` on the page and an inline floating editor directly at the clicked coordinates.
  - Uses an `IntersectionObserver` in continuous mode to update `currentPage` as the user scrolls.

### `annotator-header.tsx`
- **Role:** Top action bar inside the PDF Annotator.
- **What it does:** Renders the Back button (with unsaved changes check), inline document title rename input, pulsing `Unsaved` badge, a Sound Volume `DropdownMenu` (with mute toggle button and `0%`–`100%` volume `Slider` that plays live audio previews), desktop `Save` (`⌘S` tooltip) / `Download PDF` / `Delete` buttons, and a compact mobile overflow `DropdownMenu` containing `Download / Share`, `Fit to Width`, `Single/Continuous View`, `Rename`, `Clear Page Markings`, and `Delete Document`.

### `annotator-dialogs.tsx`
- **Role:** Houses the confirmation modal dialogs for the PDF Annotator:
  1. **Unsaved Changes Modal (`unsavedLeaveOpen`)**: Prompts the user to `Keep Editing`, `Leave Without Saving`, or `Save & Leave`.
  2. **Delete Document Modal (`deleteConfirmOpen`)**: Confirms permanent deletion of the PDF.

### `use-pdf-document.ts`
- **Role:** Custom hook managing PDF.js document lifecycle and navigation.
- **What it does:** Configures `pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'`, loads the PDF from `signedUrl` with `cMapUrl` support, tracks `numPages`, `currentPage`, `zoom`, and `viewMode` (`'continuous'` vs `'single'`), and integrates `usePinchZoom`.

### `use-pinch-zoom.ts`
- **Role:** Custom hook for mobile 2-finger pinch-to-zoom and `Fit to Width`.
- **What it does:** Attaches touch listeners to `containerRef` to preview scale transforms on `pagesWrapperRef` during a 2-finger pinch (blocking whole-page browser zoom) and commits a clamped zoom (`0.5` to `3.0`) on touch end. Also provides `handleZoomFitWidth` to calculate the exact scale needed to fit the container width.

### `use-pdf-drawing.ts`
- **Role:** Custom hook for annotation state, undo/redo history, freehand drawing, and erasing.
- **What it does:**
  - Maintains `annotations`, `isDirty`, `history`, and `historyIndex` (`handleUndo`, `handleRedo`, `handleClearPage`, `handleDeleteText`).
  - Handles canvas pointer events (`handlePointerDown`, `handlePointerMove`, `handlePointerUp`) with multi-touch guards (`e.pointerType === 'touch' && !e.isPrimary`), incremental 2D canvas drawing for zero-latency stroke feedback, and looping audio triggers via `soundManager`.
  - Implements `handleEraseAt` to remove strokes (both rect-based and point-based) and text notes near the eraser cursor.

### `use-text-selection-highlight.ts`
- **Role:** Custom hook for `Snap Text` highlighter mode.
- **What it does:** Starts looping highlighter audio when the user presses down on `.pdf-text-layer` (guarding against duplicate `mousedown` events via `isSelectingHighlightRef`), and listens for global `pointerup`/`mouseup`/`touchend` events to fade out the drawing sound, read the browser's `Selection` range, clip client rects to the page's text layer bounds, merge adjacent rects on the same line via `mergeLineRects`, and commit crisp rectangular highlighter strokes.

### `sound-manager.ts`
- **Role:** Singleton audio engine (`soundManager`) for sound-reactive highlighting, drawing, and UI sound previews.
- **What it does:**
  - Deduplicates concurrent `preloadSounds()` calls via `preloadPromise` to fetch and decode all highlighter and pen MP3 files into Web Audio API `AudioBuffer`s (with preloaded `HTMLAudioElement` clones as an instant fallback).
  - Unlocks the `AudioContext` and decodes any pending raw buffers (`decodePendingBuffers`) on first user interaction (`unlockAudio`).
  - Manages mute and volume state (`0%`–`100%`, with `50%` mapped to the `0.8` baseline gain) and updates active gain nodes in real time.
  - Provides short (~280ms) ramped one-shot bursts (`playOneShot` and throttled `playVolumePreview`) for instant sound feedback when selecting highlighter/pen colors, switching tools, or dragging the volume slider.
  - Loops stroke audio seamlessly while highlighting or drawing (`startDrawingSound`) and enforces a `180ms` minimum audible duration (`stopTimer`) with a smooth linear gain ramp fade-out when a stroke ends (`stopDrawingSound`), ensuring quick taps/selections are always audible and looping sources are never orphaned.

### `pdf-export.ts`
- **Role:** Bakes annotations into a downloadable/shareable PDF file.
- **What it does:** Fetches the original PDF bytes, renders each annotated page's strokes and text notes onto a 2x resolution offscreen canvas, embeds the PNG overlay onto the PDF page via `pdf-lib`, and either invokes the native mobile share sheet (`navigator.canShare` / `navigator.share`) or triggers a browser file download (`<title>-highlighted.pdf`).

### `annotator-utils.ts`
- **Role:** Pure helper functions and color constants for the annotator.
- **Key Exports:**
  - `mergeLineRects`: Merges word/character client rects on the same horizontal line into a single continuous highlight rectangle.
  - `drawStrokesOnCanvas`: Renders `DrawingStroke[]` onto a 2D canvas using `'multiply'` blending for highlighters and `'source-over'` for pen ink.
  - `PEN_PRESET_COLORS` & `TEXT_PRESET_COLORS`: Preset hex color palettes.

---

## 5. Annotator Toolbars (`src/components/features/highlight/annotator/toolbar/`)

### `annotator-toolbar.tsx`
- **Role:** Entry component and prop interface (`AnnotatorToolbarProps`) that renders `<DesktopToolbar />`, `<MobileToolbar />`, or both based on the `variant` prop (`'desktop' | 'mobile' | 'both'`).

### `desktop-toolbar.tsx` & `desktop-tool-options.tsx`
- **Role:** Top docked toolbar displayed on `xl` screens and larger.
- **What they do:**
  - `desktop-toolbar.tsx` renders the primary tool switcher (`Pan`, `Highlighter`, `Pen`, `Text`, `Eraser`) with keyboard shortcut tooltips (`V`, `H`, `P`, `T`, `E`), Undo/Redo/Clear buttons (`⌘Z`, `⌘⇧Z`), Page navigation + View Mode toggle (`Single Page` vs `Continuous Scroll`), a locally tracked 60fps Zoom slider (`50%`–`300%`) + `Fit to Width` button, and the Audio Mute toggle button.
  - `desktop-tool-options.tsx` renders the context-sensitive middle section for the active tool (`Snap Text` vs `Freehand` mode toggle, highlighter color swatches with instant sound preview, pen preset swatches with sound preview + ReUI `ColorPicker` popover + labeled thickness buttons, and text style/size/color pickers with ReUI `ColorPicker`).

### `mobile-toolbar.tsx` & `mobile-tool-options.tsx`
- **Role:** Bottom docked toolbar and options pill displayed on screens below `xl`.
- **What they do:**
  - `mobile-toolbar.tsx` renders the docked bottom bar (`Pan`, `Highlighter`, `Pen`, `Text`, `Eraser`, `Undo`, `Redo`, `Page X/Y`, `Mute`) and automatically shows `<MobileToolOptions />` when `highlighter`, `pen`, `text`, or `select` is active.
  - `mobile-tool-options.tsx` renders the horizontally scrollable pill above the bottom bar for configuring highlighter mode, highlighter/pen colors (with instant sound preview), labeled pen stroke width, text font size/color, or `Fit Width` in Pan mode.

