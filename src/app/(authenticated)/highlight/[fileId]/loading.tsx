import { Skeleton } from '@/src/components/ui/skeleton'

export default function DocumentHighlightLoading() {
  return (
    <div className="mx-auto w-full p-3 min-w-0 h-full flex flex-col">
      <div className="flex flex-col h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-7.5rem)] w-full max-w-full min-w-0 gap-2 overflow-hidden">
        {/* Annotator Header */}
        <div className="flex items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Skeleton className="h-8 w-8 rounded-md shrink-0" />
            <Skeleton className="h-5 w-44 sm:w-64" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Skeleton className="h-8 w-8 rounded-md hidden sm:block" />
            <Skeleton className="h-8 w-8 rounded-md hidden sm:block" />
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
        </div>

        {/* Desktop Toolbar */}
        <div className="z-20 w-full max-w-full min-w-0 shrink-0 hidden xl:block">
          <div className="flex items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-8 rounded-md" />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-8 rounded-md" />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          </div>
        </div>

        {/* PDF Viewport */}
        <div className="flex-1 min-h-0 w-full rounded-xl border bg-muted/20 p-4 sm:p-6 flex items-start justify-center overflow-hidden">
          <div className="w-full max-w-3xl h-full rounded-lg border bg-card p-6 sm:p-10 shadow-xs space-y-5">
            <Skeleton className="h-7 w-2/3" />
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <Skeleton className="h-40 w-full rounded-lg" />
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </div>

        {/* Mobile Toolbar */}
        <div className="z-20 w-full max-w-full min-w-0 shrink-0 block xl:hidden">
          <div className="flex items-center justify-around gap-1.5 rounded-xl border bg-card px-2 py-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-8 rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
