'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { UsageRights, UsageRightsScope } from '@/types'

export interface UsageRightsInput {
  deal_id: string
  deliverable_id?: string | null
  scope: UsageRightsScope
  description?: string | null
  start_date: string
  duration_days: number
  is_perpetual: boolean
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

export async function createUsageRights(
  input: UsageRightsInput
): Promise<{ data: UsageRights | null; error: string | null }> {
  try {
    const supabase = createServerClient()
    const workspaceId = await getActiveWorkspaceId()

    const { data, error } = await supabase
      .from('usage_rights')
      .insert({
        deal_id: input.deal_id,
        workspace_id: workspaceId,
        deliverable_id: input.deliverable_id || null,
        scope: input.scope,
        description: input.description || null,
        start_date: input.start_date,
        duration_days: input.duration_days,
        is_perpetual: input.is_perpetual,
        notes: input.notes || null,
      })
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/usage-rights')
    revalidatePath(`/deals/${input.deal_id}`)
    revalidatePath('/dashboard')
    return { data: data as UsageRights, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to create usage rights grant' }
  }
}

export async function updateUsageRights(
  id: string,
  input: Partial<UsageRightsInput>
): Promise<{ data: UsageRights | null; error: string | null }> {
  try {
    const supabase = createServerClient()

    const { data, error } = await supabase
      .from('usage_rights')
      .update(input)
      .eq('id', id)
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/usage-rights')
    if (data?.deal_id) revalidatePath(`/deals/${data.deal_id}`)
    revalidatePath('/dashboard')
    return { data: data as UsageRights, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update usage rights grant' }
  }
}

export async function deleteUsageRights(id: string, dealId?: string): Promise<{ error: string | null }> {
  try {
    const supabase = createServerClient()
    const { error } = await supabase.from('usage_rights').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/usage-rights')
    if (dealId) revalidatePath(`/deals/${dealId}`)
    revalidatePath('/dashboard')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to delete usage rights grant' }
  }
}
