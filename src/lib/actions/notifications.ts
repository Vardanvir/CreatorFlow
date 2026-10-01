'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'

async function getContext() {
  const supabase = createServerClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) throw new Error('Not authenticated')
  return { supabase, userId: userData.user.id }
}

export async function markNotificationRead(id: string): Promise<{ error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/notifications')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to mark notification as read' }
  }
}

/**
 * Marks every unread notification visible to the current user as read —
 * their own rows plus any workspace-wide (user_id IS NULL) rows, matching
 * the same visibility rule used by the unread-count hook and the RLS
 * policy itself. Workspace-wide rows updated this way only become "read"
 * from this user's perspective in spirit; since user_id stays null, the
 * is_read flag is shared across whoever last marked it, which is an
 * accepted simplification for this phase (workspace-wide notifications are
 * the minority case — almost everything generated today has a real owner).
 */
export async function markAllNotificationsRead(): Promise<{ error: string | null }> {
  try {
    const { supabase, userId } = await getContext()
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('is_read', false)
      .or(`user_id.eq.${userId},user_id.is.null`)

    if (error) return { error: error.message }

    revalidatePath('/notifications')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to mark all as read' }
  }
}
