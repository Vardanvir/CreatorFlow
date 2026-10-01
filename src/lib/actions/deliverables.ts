'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { Deliverable, DeliverableStatus } from '@/types'

export interface DeliverableInput {
  deal_id: string
  title: string
  description?: string | null
  type: string
  platform?: string | null
  status: DeliverableStatus
  due_date?: string | null
  content_url?: string | null
  notes?: string | null
}

async function getActiveWorkspaceId() {
  const supabase = createServerClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) throw new Error('Not authenticated')

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) throw new Error('No active workspace')
  return profile.active_workspace_id as string
}

export async function createDeliverable(
  input: DeliverableInput
): Promise<{ data: Deliverable | null; error: string | null }> {
  try {
    const supabase = createServerClient()
    const workspaceId = await getActiveWorkspaceId()

    const { data, error } = await supabase
      .from('deliverables')
      .insert({
        deal_id: input.deal_id,
        workspace_id: workspaceId,
        title: input.title,
        description: input.description || null,
        type: input.type,
        platform: input.platform || null,
        status: input.status,
        due_date: input.due_date || null,
        content_url: input.content_url || null,
        notes: input.notes || null,
      })
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/deliverables')
    revalidatePath(`/deals/${input.deal_id}`)
    revalidatePath('/dashboard')
    return { data: data as Deliverable, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to create deliverable' }
  }
}

export async function updateDeliverable(
  id: string,
  input: Partial<DeliverableInput>
): Promise<{ data: Deliverable | null; error: string | null }> {
  try {
    const supabase = createServerClient()

    const { data, error } = await supabase
      .from('deliverables')
      .update(input)
      .eq('id', id)
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/deliverables')
    if (data?.deal_id) revalidatePath(`/deals/${data.deal_id}`)
    revalidatePath('/dashboard')
    return { data: data as Deliverable, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update deliverable' }
  }
}

export async function updateDeliverableStatus(
  id: string,
  status: DeliverableStatus
): Promise<{ data: Deliverable | null; error: string | null }> {
  return updateDeliverable(id, { status })
}

export async function deleteDeliverable(id: string, dealId?: string): Promise<{ error: string | null }> {
  try {
    const supabase = createServerClient()
    const { error } = await supabase.from('deliverables').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/deliverables')
    if (dealId) revalidatePath(`/deals/${dealId}`)
    revalidatePath('/dashboard')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to delete deliverable' }
  }
}

export async function getDeliverables(filters?: {
  status?: DeliverableStatus[]
  dealId?: string
  search?: string
}): Promise<{ data: Deliverable[]; error: string | null }> {
  try {
    const supabase = createServerClient()
    const workspaceId = await getActiveWorkspaceId()

    let query = supabase
      .from('deliverables')
      .select('*, deals(id, brand_name, status)')
      .eq('workspace_id', workspaceId)
      .order('due_date', { ascending: true, nullsFirst: false })

    if (filters?.status && filters.status.length > 0) {
      query = query.in('status', filters.status)
    }
    if (filters?.dealId) {
      query = query.eq('deal_id', filters.dealId)
    }
    if (filters?.search) {
      query = query.ilike('title', `%${filters.search}%`)
    }

    const { data, error } = await query
    if (error) return { data: [], error: error.message }

    return { data: (data || []) as Deliverable[], error: null }
  } catch (e: any) {
    return { data: [], error: e.message || 'Failed to load deliverables' }
  }
}
