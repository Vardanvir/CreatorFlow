'use client'
import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase'

const POLL_INTERVAL_MS = 60_000

/**
 * Single source of truth for the current user's unread notification count.
 * Used by both Sidebar (desktop) and Topbar (universal, including mobile).
 *
 * Two bugs this fixes relative to the original one-off fetch in
 * (app)/layout.tsx:
 * 1. The original query only checked `user_id = current user`, silently
 *    excluding workspace-wide notifications (user_id IS NULL). This matches
 *    the RLS policy's own visibility rule exactly: a user can see their own
 *    rows OR any row with a null user_id in their workspace.
 * 2. The original fetch ran once on mount and never refreshed — marking
 *    everything read on /notifications wouldn't update the badge elsewhere
 *    until a full page reload. This hook refetches on every route change
 *    and polls every 60s to also catch the daily batch job's inserts,
 *    without needing a Realtime subscription for what's currently a
 *    once-a-day background job.
 */
export function useUnreadNotifications() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const pathname = usePathname()
  const supabase = createClient()

  const refresh = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) {
      setUnreadCount(0)
      setLoading(false)
      return
    }

    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false)
      .or(`user_id.eq.${userData.user.id},user_id.is.null`)

    setUnreadCount(count || 0)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh, pathname])

  useEffect(() => {
    const interval = setInterval(refresh, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [refresh])

  return { unreadCount, loading, refresh }
}
