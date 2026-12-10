import { redirect } from 'next/navigation'
import { getServerUser } from '@/src/lib/supabase/server'
import { getUserDisplayName } from '@/src/lib/user'
import AuthenticatedLayoutClient from './layout-client'

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getServerUser()

  if (!user) {
    redirect('/login')
  }

  const sidebarUser = {
    displayName: getUserDisplayName(user, 'Sonic Ink User'),
    email: user.email ?? null,
  }

  return (
    <AuthenticatedLayoutClient user={sidebarUser}>
      {children}
    </AuthenticatedLayoutClient>
  )
}