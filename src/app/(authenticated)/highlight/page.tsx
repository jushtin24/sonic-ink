import { createClient, getServerUser } from '@/src/lib/supabase/server'
import { DocumentList } from '@/src/components/features/highlight/document-list'
import type {
  HighlightDocument,
  HighlightDocumentListItem,
} from '@/src/types/highlight'

export const dynamic = 'force-dynamic'

export default async function HighlightPage() {
  const user = await getServerUser()

  let initialDocuments: HighlightDocumentListItem[] = []
  let initialTags: string[] = []

  if (user) {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('highlight_documents')
      .select('id, user_id, title, file_path, file_size, tags, annotations, created_at, updated_at')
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
      const tagSet = new Set<string>()
      initialDocuments = (data as HighlightDocument[]).map((doc) => {
        const annotationCount =
          doc.annotations?.reduce(
            (sum, p) => sum + (p.strokes?.length || 0) + (p.texts?.length || 0),
            0
          ) || 0

        doc.tags?.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim().toLowerCase())
        })

        return {
          id: doc.id,
          user_id: doc.user_id,
          title: doc.title,
          file_path: doc.file_path,
          file_size: doc.file_size,
          tags: doc.tags,
          created_at: doc.created_at,
          updated_at: doc.updated_at,
          annotation_count: annotationCount,
        }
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