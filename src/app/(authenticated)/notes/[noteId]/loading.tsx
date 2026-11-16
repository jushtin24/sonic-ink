import { Skeleton } from '@/src/components/ui/skeleton'

export default function NoteDocumentLoading() {
  return (
    <div className="mx-auto w-full p-3 min-w-0 h-full flex flex-col">
      <div className="flex flex-col h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-7.5rem)] w-full max-w-full min-w-0 gap-2 overflow-hidden">
        {/* Note Header */}
        <div className="flex items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Skeleton className="h-8 w-8 rounded-md shrink-0" />
            <Skeleton className="h-5 w-40 sm:w-56" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Skeleton className="h-4 w-20 hidden sm:block" />
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
        </div>

        {/* Desktop Toolbar */}
        <div className="z-20 w-full max-w-full min-w-0 shrink-0 hidden xl:block">
          <div className="flex items-center gap-1.5 rounded-xl border bg-card px-3 py-2 overflow-hidden">
            {Array.from({ length: 14 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-7 rounded-md shrink-0" />
            ))}
          </div>
        </div>

        {/* Scrollable Note Document Viewport */}
        <div className="relative flex-1 min-h-0 w-full max-w-full min-w-0 overflow-hidden rounded-xl border bg-muted/20 p-2 sm:p-4 md:p-6">
          <div className="mx-auto w-full max-w-4xl flex flex-col space-y-4 h-full">
            {/* Note Metadata Header: Title + Tags */}
            <div className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6 shadow-2xs">
              <Skeleton className="h-8 sm:h-9 w-2/3" />
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/60">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            </div>

            {/* Tiptap Rich-Text Editor Surface */}
            <div className="flex-1 flex flex-col justify-between rounded-2xl border bg-card p-5 sm:p-8 shadow-2xs">
              <div className="space-y-4">
                <Skeleton className="h-6 w-1/2" />
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
                <div className="space-y-2.5 pt-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-3">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3.5 w-40" />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Toolbar */}
        <div className="z-20 w-full max-w-full min-w-0 shrink-0 block xl:hidden">
          <div className="flex items-center justify-around gap-1.5 rounded-xl border bg-card px-2 py-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-8 rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
