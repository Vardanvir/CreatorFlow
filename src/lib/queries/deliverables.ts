import { createClient } from '@/lib/supabase'

export async function fetchDeliverablesClient() {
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
    .from('deliverables')
    .select('*, deals(id, brand_name, status)')
    .eq('workspace_id', profile.active_workspace_id)
    .order('due_date', { ascending: true, nullsFirst: false })

  if (error) {
    console.error(error)
    return []
  }
  return data || []
}

export async function fetchDealsForSelect() {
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
    .from('deals')
    .select('id, brand_name, campaign_name, status')
    .eq('workspace_id', profile.active_workspace_id)
    .not('status', 'in', '(cancelled)')
    .order('created_at', { ascending: false })

  if (error) {
    console.error(error)
    return []
  }
  return data || []
}
