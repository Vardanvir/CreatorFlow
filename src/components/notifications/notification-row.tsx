'use client'
import { formatRelative } from '@/lib/utils'
import {
  Clock, AlertTriangle, Receipt, CheckCircle2, ShieldAlert, ShieldX, Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { markNotificationRead } from '@/lib/actions/notifications'
import { useRouter } from 'next/navigation'
import type { Notification, NotificationType } from '@/types'

const TYPE_CONFIG: Record<NotificationType, { icon: typeof Clock; color: string }> = {
  deliverable_due_soon: { icon: Clock, color: 'bg-brand-50 text-brand-600' },
  deliverable_overdue: { icon: AlertTriangle, color: 'bg-danger-50 text-danger-500' },
  invoice_overdue: { icon: Receipt, color: 'bg-danger-50 text-danger-500' },
  invoice_paid: { icon: CheckCircle2, color: 'bg-success-50 text-success-700' },
  usage_rights_expiring: { icon: ShieldAlert, color: 'bg-warning-50 text-warning-700' },
  usage_rights_expired: { icon: ShieldX, color: 'bg-danger-50 text-danger-500' },
  payment_received: { icon: Wallet, color: 'bg-success-50 text-success-700' },
  deal_status_changed: { icon: Clock, color: 'bg-ink-100 text-ink-500' }, // unused in Phase 8, kept for type completeness
}

interface NotificationRowProps {
  notification: Notification
  onRead: (id: string) => void
}

/**
 * Resolves where a notification should navigate to. Every notification type
 * generated today is tied to a deal (directly via deal_id, or indirectly via
 * a deliverable/invoice/usage-rights record that belongs to one), and every
 * one of those record types has its detail view living on the deal page's
 * tabs — so the deal page is always the right destination.
 */
function getNotificationLink(notification: Notification): string | null {
  if (notification.deal_id) return `/deals/${notification.deal_id}`
  return null
}

export function NotificationRow({ notification, onRead }: NotificationRowProps) {
  const router = useRouter()
  const config = TYPE_CONFIG[notification.type]
  const Icon = config.icon
  const link = getNotificationLink(notification)
  const dealName = notification.deals?.brand_name

  async function handleOpen() {
    if (!notification.is_read) {
      onRead(notification.id)
      await markNotificationRead(notification.id)
    }
    if (link) router.push(link)
  }

  async function handleMarkReadOnly(e: React.MouseEvent) {
    e.stopPropagation()
    if (notification.is_read) return
    onRead(notification.id)
    await markNotificationRead(notification.id)
  }

  return (
    <div
      onClick={handleOpen}
      className={cn(
        'flex items-start gap-3 p-4 border rounded-xl transition-colors cursor-pointer',
        notification.is_read
          ? 'bg-surface-0 border-surface-200 hover:border-surface-300'
          : 'bg-brand-50/40 border-brand-100 hover:border-brand-200'
      )}
    >
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', config.color)}>
        <Icon className="w-4 h-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-ink-900">{notification.title}</span>
          {dealName && <span className="text-xs text-brand-500 shrink-0">{dealName}</span>}
        </div>
        {notification.body && (
          <p className="text-sm text-ink-500 mt-0.5">{notification.body}</p>
        )}
        <span className="text-xs text-ink-300 mt-1 block">{formatRelative(notification.created_at)}</span>
      </div>

      {!notification.is_read && (
        <button
          onClick={handleMarkReadOnly}
          title="Mark as read"
          className="w-2.5 h-2.5 rounded-full bg-brand-500 shrink-0 mt-1.5 hover:ring-4 hover:ring-brand-100 transition-all"
        />
      )}
    </div>
  )
}
