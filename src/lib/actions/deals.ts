'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { Deal, DealStatus } from '@/types'

export interface DealInput {
  brand_name: string
  campaign_name?: string | null
  brand_contact_name?: string | null
  brand_contact_email?: string | null
  platform?: string | null
  deal_value: number
  currency?: string
  status: DealStatus
  start_date?: string | null
  end_date?: string | null
  notes?: string | null
  title?: string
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
  return { workspaceId: profile.active_workspace_id as string, userId: userData.user.id }
}

export async function createDeal(input: DealInput): Promise<{ data: Deal | null; error: string | null }> {
  try {
    const supabase = createServerClient()
    const { workspaceId, userId } = await getActiveWorkspaceId()

    const { data, error } = await supabase
      .from('deals')
      .insert({
        workspace_id: workspaceId,
        created_by: userId,
        owner_id: userId,
        brand_name: input.brand_name,
        campaign_name: input.campaign_name || null,
        brand_contact_name: input.brand_contact_name || null,
        brand_contact_email: input.brand_contact_email || null,
        platform: input.platform || null,
        deal_value: input.deal_value,
        currency: input.currency || 'INR',
        status: input.status,
        start_date: input.start_date || null,
        end_date: input.end_date || null,
        notes: input.notes || null,
        title: input.title || input.campaign_name || `${input.brand_name} deal`,
      })
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/deals')
    revalidatePath('/dashboard')
    return { data: data as Deal, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to create deal' }
  }
}

export async function updateDeal(
  id: string,
  input: Partial<DealInput>
): Promise<{ data: Deal | null; error: string | null }> {
  try {
    const supabase = createServerClient()

    const updatePayload: Record<string, any> = { ...input }
    // title falls back to campaign/brand name if not explicitly provided
    if (!updatePayload.title && (input.campaign_name || input.brand_name)) {
      delete updatePayload.title
    }

    const { data, error } = await supabase
      .from('deals')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/deals')
    revalidatePath(`/deals/${id}`)
    revalidatePath('/dashboard')
    return { data: data as Deal, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update deal' }
  }
}

export async function updateDealStatus(
  id: string,
  status: DealStatus
): Promise<{ data: Deal | null; error: string | null }> {
  return updateDeal(id, { status })
}

export async function deleteDeal(id: string): Promise<{ error: string | null }> {
  try {
    const supabase = createServerClient()
    const { error } = await supabase.from('deals').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/deals')
    revalidatePath('/dashboard')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to delete deal' }
  }
}

export async function getDeals(filters?: {
  status?: DealStatus[]
  platform?: string
  search?: string
}): Promise<{ data: Deal[]; error: string | null }> {
  try {
    const supabase = createServerClient()
    const { workspaceId } = await getActiveWorkspaceId()

    let query = supabase
      .from('deals')
      .select('*, deliverables(id, status), invoices(id, status, total_amount)')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })

    if (filters?.status && filters.status.length > 0) {
      query = query.in('status', filters.status)
    }
    if (filters?.platform) {
      query = query.eq('platform', filters.platform)
    }
    if (filters?.search) {
      query = query.or(
        `brand_name.ilike.%${filters.search}%,campaign_name.ilike.%${filters.search}%,title.ilike.%${filters.search}%`
      )
    }

    const { data, error } = await query
    if (error) return { data: [], error: error.message }

    return { data: (data || []) as Deal[], error: null }
  } catch (e: any) {
    return { data: [], error: e.message || 'Failed to load deals' }
  }
}

export async function getDealById(id: string): Promise<{ data: Deal | null; error: string | null }> {
  try {
    const supabase = createServerClient()
    const { data, error } = await supabase
      .from('deals')
      .select('*, deliverables(*), invoices(*, payments(*))')
      .eq('id', id)
      .single()

    if (error) return { data: null, error: error.message }
    return { data: data as Deal, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to load deal' }
  }
}
