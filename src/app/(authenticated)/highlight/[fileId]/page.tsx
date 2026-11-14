import { notFound, redirect } from 'next/navigation'
import { getHighlightDocumentById } from '@/src/app/actions/highlight'
import { PdfAnnotator } from '@/src/components/features/highlight/annotator/pdf-annotator'

export const dynamic = 'force-dynamic'

export default async function DocumentHighlightPage({
  params,
}: {
  params: Promise<{ fileId: string }>
}) {
  const { fileId } = await params

  if (!fileId) {
    redirect('/highlight')
  }

  const result = await getHighlightDocumentById(fileId)

  if (!result.success || !result.document || !result.signedUrl) {
    notFound()
  }

  return (
    <div className="mx-auto w-full p-3 min-w-0 h-full flex flex-col">
      <PdfAnnotator
        document={result.document}
        signedUrl={result.signedUrl}
      />
    </div>
  )
}

