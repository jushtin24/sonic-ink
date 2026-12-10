import Link from 'next/link'
import { buttonVariants } from '@/src/components/ui/button'
import { FileQuestion } from 'lucide-react'
import { cn } from 'cn'

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background p-6 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FileQuestion className="size-7" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The document, note, or page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link href="/dashboard" className={cn(buttonVariants({ variant: 'default' }))}>
          Go to Dashboard
        </Link>
        <Link href="/notes" className={cn(buttonVariants({ variant: 'outline' }))}>
          Browse Notes
        </Link>
      </div>
    </div>
  )
}
