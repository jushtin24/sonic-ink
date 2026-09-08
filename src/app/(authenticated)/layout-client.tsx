'use client'

import { signOut } from '@/src/app/actions/auth'
import type { User } from '@supabase/supabase-js'

export default function AuthenticatedLayoutClient({
  user,
  children,
}: {
  user: User
  children: React.ReactNode
}) {
  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem' }}>
        <span>{user.email}</span>
        <form action={signOut}>
          <button type="submit">Sign Out</button>
        </form>
      </header>
      <main>{children}</main>
    </div>
  )
}