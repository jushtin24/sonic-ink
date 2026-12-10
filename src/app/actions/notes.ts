'use server'

import { revalidatePath } from 'next/cache'
import { createClient, getServerUser } from '@/src/lib/supabase/server'
import type { NoteDocument, CreateNoteInput, UpdateNoteInput } from '@/src/types/notes'

function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()*\\]/g, ' ').replace(/\s+/g, ' ').trim()
}

export async function getNoteDocuments(params?: { search?: string; tag?: string }) {
  try {
    const user = await getServerUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', data: [] as NoteDocument[] }
    }

    const supabase = await createClient()
    let query = supabase
      .from('note_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (params?.search && params.search.trim().length > 0) {
      const q = sanitizePostgrestSearch(params.search)
      if (q.length > 0) {
        query = query.or(`title.ilike.%${q}%,plain_text.ilike.%${q}%`)
      }
    }

    if (params?.tag && params.tag !== 'all') {
      query = query.contains('tags', [params.tag])
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching note documents:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })
      return { success: false, error: error.message, data: [] as NoteDocument[] }
    }

    return { success: true, data: (data as NoteDocument[]) || [] }
  } catch (err: unknown) {
    console.error('Exception fetching note documents:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      data: [] as NoteDocument[],
    }
  }
}

export async function getAllNoteTags(): Promise<{ success: boolean; tags: string[] }> {
  try {
    const user = await getServerUser()

    if (!user) {
      return { success: false, tags: [] }
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('note_documents')
      .select('tags')
      .eq('user_id', user.id)

    if (error || !data) {
      return { success: false, tags: [] }
    }

    const tagSet = new Set<string>()
    data.forEach((row: { tags: string[] | null }) => {
      if (Array.isArray(row.tags)) {
        row.tags.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim().toLowerCase())
        })
      }
    })

    return { success: true, tags: Array.from(tagSet).sort() }
  } catch (err) {
    console.error('Error fetching note tags:', err)
    return { success: false, tags: [] }
  }
}

export async function getNoteDocumentById(id: string) {
  try {
    const user = await getServerUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', document: null }
    }

    const supabase = await createClient()
    const { data: document, error } = await supabase
      .from('note_documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error || !document) {
      return {
        success: false,
        error: error?.message || 'Note not found',
        document: null,
      }
    }

    return {
      success: true,
      document: document as NoteDocument,
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      document: null,
    }
  }
}

export async function createNoteDocument(input: CreateNoteInput) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', document: null }
    }

    const title = input.title.trim() || 'Untitled Note'
    const normalizedTags = Array.isArray(input.tags)
      ? Array.from(
          new Set(
            input.tags
              .map((t) => t.trim().toLowerCase())
              .filter(Boolean)
          )
        )
      : []

    const { data: newNote, error: insertError } = await supabase
      .from('note_documents')
      .insert({
        user_id: user.id,
        title,
        tags: normalizedTags,
        content: input.content ?? '',
        plain_text: input.plain_text ?? '',
      })
      .select()
      .single()

    if (insertError || !newNote) {
      console.error('Error creating note document:', insertError)
      return {
        success: false,
        error: insertError?.message || 'Failed to create note',
        document: null,
      }
    }

    revalidatePath('/notes')
    revalidatePath('/dashboard')
    return { success: true, document: newNote as NoteDocument }
  } catch (err: unknown) {
    console.error('Exception creating note document:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error creating note',
      document: null,
    }
  }
}

export async function updateNoteDocument(id: string, updates: UpdateNoteInput) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', document: null }
    }

    const payload: {
      title?: string
      tags?: string[]
      content?: string
      plain_text?: string
      updated_at: string
    } = {
      updated_at: new Date().toISOString(),
    }

    if (typeof updates.title === 'string' && updates.title.trim().length > 0) {
      payload.title = updates.title.trim()
    }

    if (Array.isArray(updates.tags)) {
      payload.tags = Array.from(
        new Set(
          updates.tags
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
        )
      )
    }

    if (typeof updates.content === 'string') {
      payload.content = updates.content
    }

    if (typeof updates.plain_text === 'string') {
      payload.plain_text = updates.plain_text
    }

    const { data, error } = await supabase
      .from('note_documents')
      .update(payload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error || !data) {
      return {
        success: false,
        error: error?.message || 'Failed to update note',
        document: null,
      }
    }

    revalidatePath('/notes')
    revalidatePath(`/notes/${id}`)
    revalidatePath('/dashboard')
    return { success: true, document: data as NoteDocument }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update note',
      document: null,
    }
  }
}

export async function deleteNoteDocument(id: string) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    const { error: deleteError } = await supabase
      .from('note_documents')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (deleteError) {
      return { success: false, error: deleteError.message }
    }

    revalidatePath('/notes')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete note',
    }
  }
}
