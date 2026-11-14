import { notFound, redirect } from 'next/navigation'
import { getNoteDocumentById, getAllNoteTags } from '@/src/app/actions/notes'
import { NoteEditor } from '@/src/components/features/notes/editor/note-editor'

export const dynamic = 'force-dynamic'

export default async function NoteDocumentPage({
  params,
}: {
  params: Promise<{ noteId: string }>
}) {
  const { noteId } = await params

  if (!noteId) {
    redirect('/notes')
  }

  const [noteResult, tagsResult] = await Promise.all([
    getNoteDocumentById(noteId),
    getAllNoteTags(),
  ])

  if (!noteResult.success || !noteResult.document) {
    notFound()
  }

  return (
    <div className="mx-auto w-full p-3 min-w-0 h-full flex flex-col">
      <NoteEditor
        initialNote={noteResult.document}
        availableTags={tagsResult.tags}
      />
    </div>
  )
}
