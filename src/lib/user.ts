import type { User } from '@supabase/supabase-js'

const METADATA_NAME_KEYS = ['username', 'full_name', 'display_name', 'name'] as const

/**
 * Resolves a human-friendly display name from Supabase user metadata,
 * falling back to the email prefix for older accounts or the provided fallback.
 */
export function getUserDisplayName(
  user: Pick<User, 'email' | 'user_metadata'> | null | undefined,
  fallback = 'Sonic Ink User'
): string {
  const metadata = user?.user_metadata as Record<string, unknown> | undefined

  if (metadata) {
    for (const key of METADATA_NAME_KEYS) {
      const value = metadata[key]
      if (typeof value === 'string') {
        const trimmed = value.trim()
        if (trimmed) return trimmed
      }
    }
  }

  const emailPrefix = user?.email?.split('@')[0]?.trim()
  if (emailPrefix) return emailPrefix

  return fallback
}
