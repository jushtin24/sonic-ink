import { createClient } from '@/src/lib/supabase/server'
import { DocumentList } from '@/src/components/features/highlight/document-list'
import type { HighlightDocument } from '@/src/types/highlight'

export const dynamic = 'force-dynamic'

export default async function HighlightPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let initialDocuments: HighlightDocument[] = []
  let initialTags: string[] = []

  if (user) {
    const { data, error } = await supabase
      .from('highlight_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (error) {
      console.error('Error fetching highlight documents in HighlightPage:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })
    } else if (data) {
      initialDocuments = data as HighlightDocument[]
      const tagSet = new Set<string>()
      initialDocuments.forEach((doc) => {
        doc.tags?.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim().toLowerCase())
        })
      })
      initialTags = Array.from(tagSet).sort()
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 h-full flex flex-col p-3">
      <DocumentList
        initialDocuments={initialDocuments}
        initialTags={initialTags}
      />
    </div>
  )
}