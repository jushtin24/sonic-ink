import { createClient, getServerUser } from '@/src/lib/supabase/server'
import { NoteList } from '@/src/components/features/notes/note-list'
import type { NoteDocumentListItem } from '@/src/types/notes'

export const dynamic = 'force-dynamic'

export default async function NotesPage() {
  const user = await getServerUser()

  let initialNotes: NoteDocumentListItem[] = []
  let initialTags: string[] = []

  if (user) {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('note_documents')
      .select('id, user_id, title, tags, plain_text, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Error fetching note documents in NotesPage:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })
    } else if (data) {
      initialNotes = data as NoteDocumentListItem[]
      const tagSet = new Set<string>()
      initialNotes.forEach((note) => {
        note.tags?.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim().toLowerCase())
        })
      })
      initialTags = Array.from(tagSet).sort()
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 h-full flex flex-col p-3">
      <NoteList initialNotes={initialNotes} initialTags={initialTags} />
    </div>
  )
}
