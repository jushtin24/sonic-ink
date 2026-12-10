import { redirect } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/server'
import { LoginPage } from '@/src/components/features/login/login-page'

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; tab?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  const params = await searchParams
  const initialTab: 'signin' | 'signup' = params.tab === 'signup' ? 'signup' : 'signin'

  return <LoginPage initialTab={initialTab} error={params.error} message={params.message} />
}