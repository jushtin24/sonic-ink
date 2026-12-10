import { createClient } from '@/src/lib/supabase/server'
import { getUserDisplayName } from '@/src/lib/user'
import { DashboardView } from '@/src/components/features/dashboard/dashboard-view'
import type { HighlightDocument } from '@/src/types/highlight'
import type { NoteDocument } from '@/src/types/notes'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let initialDocuments: HighlightDocument[] = []
  let initialNotes: NoteDocument[] = []

  if (user) {
    const [highlightResult, notesResult] = await Promise.all([
      supabase
        .from('highlight_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false }),
      supabase
        .from('note_documents')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false }),
    ])

    if (highlightResult.error) {
      console.error('Error fetching highlight documents in DashboardPage:', {
        message: highlightResult.error.message,
        code: highlightResult.error.code,
        details: highlightResult.error.details,
        hint: highlightResult.error.hint,
      })
    } else if (highlightResult.data) {
      initialDocuments = highlightResult.data as HighlightDocument[]
    }

    if (notesResult.error) {
      console.error('Error fetching note documents in DashboardPage:', {
        message: notesResult.error.message,
        code: notesResult.error.code,
        details: notesResult.error.details,
        hint: notesResult.error.hint,
      })
    } else if (notesResult.data) {
      initialNotes = notesResult.data as NoteDocument[]
    }
  }

  const userName = getUserDisplayName(user, 'Study Partner')

  return (
    <div className="mx-auto w-full min-w-0 h-full flex flex-col p-3">
      <DashboardView
        userName={userName}
        initialDocuments={initialDocuments}
        initialNotes={initialNotes}
      />
    </div>
  )
}
