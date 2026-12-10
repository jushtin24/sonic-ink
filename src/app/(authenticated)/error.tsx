'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button, buttonVariants } from '@/src/components/ui/button'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { cn } from 'cn'

export default function AuthenticatedError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Unhandled authenticated route error:', error)
  }, [error])

  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" />
      </div>
      <h2 className="text-xl font-bold tracking-tight">Something went wrong</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        An unexpected error occurred while loading this page. Your saved data is safe.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button type="button" onClick={reset} className="gap-1.5">
          <RotateCcw className="size-4" />
          <span>Try Again</span>
        </Button>
        <Link href="/dashboard" className={cn(buttonVariants({ variant: 'outline' }))}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
