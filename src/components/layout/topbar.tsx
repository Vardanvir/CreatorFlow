'use client'
import { Menu, Bell } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MobileNav } from './mobile-nav'
import { useUnreadNotifications } from '@/hooks/use-unread-notifications'
import { cn } from '@/lib/utils'

export function Topbar({ title, actions }: { title: string; actions?: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { unreadCount } = useUnreadNotifications()
  const pathname = usePathname()
  const onNotificationsPage = pathname === '/notifications'

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-surface-50/80 backdrop-blur-sm border-b border-surface-200">
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileOpen(true)} className="md:hidden p-2 -ml-2 rounded-lg hover:bg-surface-100">
            <Menu className="w-5 h-5 text-ink-700" />
          </button>
          <h1 className="text-lg font-semibold text-ink-900">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className={cn(
              'relative p-2 rounded-lg transition-colors',
              onNotificationsPage ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-surface-100 hover:text-ink-700'
            )}
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-500 ring-2 ring-surface-50" />
            )}
          </Link>
          {actions}
        </div>
      </header>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  )
}
