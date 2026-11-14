import { createClient } from '@/src/lib/supabase/server'
import { NoteList } from '@/src/components/features/notes/note-list'
import type { NoteDocument } from '@/src/types/notes'

export const dynamic = 'force-dynamic'

export default async function NotesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let initialNotes: NoteDocument[] = []
  let initialTags: string[] = []

  if (user) {
    const { data, error } = await supabase
      .from('note_documents')
      .select('*')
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
      initialNotes = data as NoteDocument[]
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
