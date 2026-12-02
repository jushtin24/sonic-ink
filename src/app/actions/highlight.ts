'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/src/lib/supabase/server'
import type { HighlightDocument, PageAnnotations } from '@/src/types/highlight'

export async function getHighlightDocuments(params?: { search?: string; tag?: string }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', data: [] }
    }

    let query = supabase
      .from('highlight_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (params?.search && params.search.trim().length > 0) {
      query = query.ilike('title', `%${params.search.trim()}%`)
    }

    if (params?.tag && params.tag !== 'all') {
      query = query.contains('tags', [params.tag])
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching highlight documents:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })
      return { success: false, error: error.message, data: [] }
    }

    return { success: true, data: (data as HighlightDocument[]) || [] }
  } catch (err: unknown) {
    console.error('Exception fetching highlight documents:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      data: [],
    }
  }
}

export async function getAllUserTags(): Promise<{ success: boolean; tags: string[] }> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, tags: [] }
    }

    const { data, error } = await supabase
      .from('highlight_documents')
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
    console.error('Error fetching user tags:', err)
    return { success: false, tags: [] }
  }
}

export async function getHighlightDocumentById(id: string) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized', document: null, signedUrl: null }
    }

    const { data: document, error } = await supabase
      .from('highlight_documents')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error || !document) {
      return { success: false, error: error?.message || 'Document not found', document: null, signedUrl: null }
    }

    // Generate signed URL valid for 2 hours
    const { data: signedData, error: signedError } = await supabase.storage
      .from('highlight_documents')
      .createSignedUrl(document.file_path, 7200)

    if (signedError || !signedData?.signedUrl) {
      console.error('Error creating signed URL:', signedError)
      return {
        success: false,
        error: signedError?.message || 'Failed to generate file access URL',
        document: null,
        signedUrl: null,
      }
    }

    return {
      success: true,
      document: document as HighlightDocument,
      signedUrl: signedData.signedUrl,
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      document: null,
      signedUrl: null,
    }
  }
}

export async function uploadHighlightDocument(formData: FormData) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    const file = formData.get('file') as File | null
    if (!file) {
      return { success: false, error: 'No file provided' }
    }

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return { success: false, error: 'Only PDF files are supported' }
    }

    // Limit to 40MB
    const MAX_SIZE = 40 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      return { success: false, error: 'File size exceeds 40MB limit' }
    }

    const customTitle = formData.get('title') as string | null
    const tagsJson = formData.get('tags') as string | null
    let tags: string[] = []
    if (tagsJson) {
      try {
        tags = JSON.parse(tagsJson)
      } catch {
        tags = tagsJson.split(',').map((t) => t.trim()).filter(Boolean)
      }
    }

    const docId = crypto.randomUUID()
    const title = (customTitle && customTitle.trim()) || file.name.replace(/\.[^/.]+$/, '')
    const filePath = `${user.id}/${docId}.pdf`

    const fileBytes = await file.arrayBuffer()
    const fileBuffer = Buffer.from(fileBytes)

    const { error: storageError } = await supabase.storage
      .from('highlight_documents')
      .upload(filePath, fileBuffer, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (storageError) {
      console.error('Storage upload error:', storageError)
      return { success: false, error: `Upload failed: ${storageError.message}` }
    }

    const { data: newDoc, error: insertError } = await supabase
      .from('highlight_documents')
      .insert({
        id: docId,
        user_id: user.id,
        title,
        file_path: filePath,
        file_size: file.size,
        tags,
        annotations: [],
      })
      .select()
      .single()

    if (insertError) {
      console.error('DB insert error:', insertError)
      // Cleanup storage on DB insert failure
      await supabase.storage.from('highlight_documents').remove([filePath])
      return { success: false, error: insertError.message }
    }

    revalidatePath('/highlight')
    revalidatePath('/dashboard')
    return { success: true, document: newDoc as HighlightDocument }
  } catch (err: unknown) {
    console.error('Upload document error:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error during upload',
    }
  }
}

export async function createHighlightDocumentRecord(params: {
  id: string
  title: string
  filePath: string
  fileSize: number
  tags: string[]
}) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    const { data: newDoc, error: insertError } = await supabase
      .from('highlight_documents')
      .insert({
        id: params.id,
        user_id: user.id,
        title: params.title,
        file_path: params.filePath,
        file_size: params.fileSize,
        tags: params.tags,
        annotations: [],
      })
      .select()
      .single()

    if (insertError) {
      console.error('DB insert error:', insertError)
      await supabase.storage.from('highlight_documents').remove([params.filePath])
      return { success: false, error: insertError.message }
    }

    revalidatePath('/highlight')
    revalidatePath('/dashboard')
    return { success: true, document: newDoc as HighlightDocument }
  } catch (err: unknown) {
    console.error('Error creating highlight document record:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error creating document record',
    }
  }
}

export async function updateHighlightDocument(
  id: string,
  updates: { title?: string; tags?: string[] }
) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    const payload: { title?: string; tags?: string[]; updated_at: string } = {
      updated_at: new Date().toISOString(),
    }
    if (typeof updates.title === 'string' && updates.title.trim().length > 0) {
      payload.title = updates.title.trim()
    }
    if (Array.isArray(updates.tags)) {
      payload.tags = updates.tags
    }

    const { data, error } = await supabase
      .from('highlight_documents')
      .update(payload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath('/highlight')
    revalidatePath(`/highlight/${id}`)
    revalidatePath('/dashboard')
    return { success: true, document: data as HighlightDocument }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update document',
    }
  }
}

export async function saveDocumentAnnotations(
  id: string,
  annotations: PageAnnotations[]
) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    const { error } = await supabase
      .from('highlight_documents')
      .update({
        annotations,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath(`/highlight/${id}`)
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save annotations',
    }
  }
}

export async function deleteHighlightDocument(id: string) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    // Retrieve file_path first
    const { data: doc, error: fetchError } = await supabase
      .from('highlight_documents')
      .select('file_path')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !doc) {
      return { success: false, error: fetchError?.message || 'Document not found' }
    }

    // Delete from storage
    if (doc.file_path) {
      await supabase.storage.from('highlight_documents').remove([doc.file_path])
    }

    // Delete record from database
    const { error: deleteError } = await supabase
      .from('highlight_documents')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (deleteError) {
      return { success: false, error: deleteError.message }
    }

    revalidatePath('/highlight')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete document',
    }
  }
}

