import { redirect } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/server'
import AuthenticatedLayoutClient from './layout-client'

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <AuthenticatedLayoutClient user={user}>
      {children}
    </AuthenticatedLayoutClient>
  )
}