import { Skeleton } from '@/src/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full min-w-0 h-full flex flex-col p-3">
      <div className="space-y-6">
        {/* Top Greeting & Quick Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-88 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Skeleton className="h-9 flex-1 rounded-md" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-24 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border bg-card p-3 space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="size-7 rounded-md" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="h-7 w-14" />
                <Skeleton className="h-3.5 w-36" />
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Continue Studying Feed */}
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="rounded-xl border bg-card p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3.5 w-64 max-w-full" />
                </div>
                <div className="flex gap-1.5">
                  <Skeleton className="h-6 w-10 rounded-full" />
                  <Skeleton className="h-6 w-12 rounded-full" />
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
              </div>
              <div className="space-y-2.5 pt-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-xl border p-3.5"
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <Skeleton className="size-9 rounded-lg shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-4/5" />
                        <div className="flex gap-1.5">
                          <Skeleton className="h-4 w-12 rounded-full" />
                          <Skeleton className="h-4 w-14 rounded-full" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5 hidden sm:block">
                      <Skeleton className="h-3.5 w-20 ml-auto" />
                      <Skeleton className="h-3 w-24 ml-auto" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Insights Sidebar */}
          <div className="space-y-6 lg:col-span-5 xl:col-span-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border bg-card p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-3.5 w-56 max-w-full" />
                </div>
                <Skeleton className="h-3 w-full rounded-full" />
                <div className="space-y-2 pt-1">
                  <Skeleton className="h-8 w-full rounded-lg" />
                  <Skeleton className="h-8 w-full rounded-lg" />
                  <Skeleton className="h-8 w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
