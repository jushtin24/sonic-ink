import { createClient } from '@/src/lib/supabase/server'

export default async function NotesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <div className="p-2">
      <h1 className="text-2xl font-semibold">Notes</h1>
      <p className="text-muted-foreground">Comming Soon</p>
    </div>
  )
}