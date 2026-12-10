'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/src/lib/supabase/server'

export async function signIn(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect(`/login?tab=signin&error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signUp(formData: FormData) {
  const supabase = await createClient()

  const rawUsername = formData.get('username')
  const username = typeof rawUsername === 'string' ? rawUsername.trim() : ''
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!username) {
    redirect(`/login?tab=signup&error=${encodeURIComponent('Username is required')}`)
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        username,
        full_name: username,
        display_name: username,
      },
    },
  })

  if (error) {
    redirect(`/login?tab=signup&error=${encodeURIComponent(error.message)}`)
  }

  redirect(`/login?tab=signup&message=${encodeURIComponent('Check your email to confirm your account')}`)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}