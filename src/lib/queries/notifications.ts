import { createClient } from '@/lib/supabase'
import type { Notification } from '@/types'

export async function fetchNotificationsClient(): Promise<Notification[]> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []

  const { data, error } = await supabase
    .from('notifications')
    .select('*, deals(id, brand_name)')
    .or(`user_id.eq.${userData.user.id},user_id.is.null`)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    console.error(error)
    return []
  }
  return (data || []) as Notification[]
}
