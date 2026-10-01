'use client'
import { useState, useEffect, useMemo } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { CheckCheck, BellOff } from 'lucide-react'
import { NotificationRow } from '@/components/notifications/notification-row'
import { fetchNotificationsClient } from '@/lib/queries/notifications'
import { markAllNotificationsRead } from '@/lib/actions/notifications'
import toast from 'react-hot-toast'
import type { Notification } from '@/types'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    const data = await fetchNotificationsClient()
    setNotifications(data)
    setLoading(false)
  }

  const groups = useMemo(() => {
    const unread = notifications.filter((n) => !n.is_read)
    const earlier = notifications.filter((n) => n.is_read)
    return { unread, earlier }
  }, [notifications])

  function handleRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
  }

  async function handleMarkAllRead() {
    setMarkingAll(true)
    const result = await markAllNotificationsRead()
    setMarkingAll(false)

    if (result.error) {
      toast.error(result.error)
      return
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    toast.success('All caught up')
  }

  const hasUnread = groups.unread.length > 0

  return (
    <>
      <Topbar
        title="Notifications"
        actions={
          hasUnread ? (
            <Button variant="secondary" size="sm" onClick={handleMarkAllRead} loading={markingAll}>
              <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
            </Button>
          ) : null
        }
      />

      <div className="p-4 md:p-6 max-w-3xl">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="border border-dashed border-surface-200 rounded-2xl py-16 text-center">
            <BellOff className="w-6 h-6 text-ink-300 mx-auto mb-3" />
            <p className="text-sm text-ink-500">You're all caught up. Nothing here yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.unread.length > 0 && (
              <NotificationGroup title="Unread" items={groups.unread} onRead={handleRead} accentClass="text-brand-600" />
            )}
            {groups.earlier.length > 0 && (
              <NotificationGroup title="Earlier" items={groups.earlier} onRead={handleRead} />
            )}
          </div>
        )}
      </div>
    </>
  )
}

function NotificationGroup({
  title, items, accentClass, onRead,
}: {
  title: string
  items: Notification[]
  accentClass?: string
  onRead: (id: string) => void
}) {
  return (
    <div>
      <h3 className={`text-xs font-semibold uppercase tracking-wide mb-2.5 ${accentClass || 'text-ink-500'}`}>
        {title} <span className="text-ink-300">{items.length}</span>
      </h3>
      <div className="space-y-2">
        {items.map((n) => (
          <NotificationRow key={n.id} notification={n} onRead={onRead} />
        ))}
      </div>
    </div>
  )
}
