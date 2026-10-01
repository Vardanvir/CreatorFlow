import { createClient } from '@/lib/supabase'

export async function fetchUsageRightsClient() {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return []

  const { data, error } = await supabase
    .from('usage_rights')
    .select('*, deals(id, brand_name, status), deliverables(id, title)')
    .eq('workspace_id', profile.active_workspace_id)
    .order('expiry_date', { ascending: true, nullsFirst: false })

  if (error) {
    console.error(error)
    return []
  }
  return data || []
}

/**
 * Count of grants expiring within the next 14 days — matches the same
 * 14-day window used by the generate_daily_notifications() Postgres
 * function, so the dashboard count and the eventual notification (Phase 8)
 * agree with each other.
 */
export async function fetchUsageRightsExpiringSoonCount(): Promise<number> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return 0

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return 0

  const fourteenDaysOut = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const today = new Date().toISOString().slice(0, 10)

  const { count, error } = await supabase
    .from('usage_rights')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', profile.active_workspace_id)
    .eq('is_perpetual', false)
    .gte('expiry_date', today)
    .lte('expiry_date', fourteenDaysOut)

  if (error) {
    console.error(error)
    return 0
  }
  return count || 0
}
