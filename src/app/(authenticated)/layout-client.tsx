'use client'

import type { User } from '@supabase/supabase-js'

import { AppSidebar } from '@/src/components/app-sidebar'
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/src/components/ui/sidebar'

export default function AuthenticatedLayoutClient({
  user,
  children,
}: {
  user: User
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <AppSidebar user={user} />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger className="-ml-1" />
          {/* Add breadcrumbs or page title here later */}
        </header>
        <main className="flex-1 p-4 md:p-6 min-w-0">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}