'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutGrid, Briefcase, ListChecks, Receipt, Wallet, ShieldCheck, FileBarChart,
  Bell, Settings, X, LogOut
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useUnreadNotifications } from '@/hooks/use-unread-notifications'
import * as Dialog from '@radix-ui/react-dialog'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/deals', label: 'Deals', icon: Briefcase },
  { href: '/deliverables', label: 'Deliverables', icon: ListChecks },
  { href: '/invoices', label: 'Invoices', icon: Receipt },
  { href: '/payments', label: 'Payments', icon: Wallet },
  { href: '/usage-rights', label: 'Usage Rights', icon: ShieldCheck },
  { href: '/reports', label: 'Reports', icon: FileBarChart },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { unreadCount } = useUnreadNotifications()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-ink-900/40 z-50 md:hidden" />
        <Dialog.Content className="fixed left-0 top-0 h-full w-72 bg-surface-0 z-50 md:hidden flex flex-col">
          <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
          <div className="flex items-center justify-between px-5 h-16 border-b border-surface-200">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center">
                <span className="text-white font-bold text-xs">C</span>
              </div>
              <span className="font-semibold text-ink-900 text-sm">CreatorFlow</span>
            </div>
            <Dialog.Close className="p-1.5 rounded-lg hover:bg-surface-100">
              <X className="w-4 h-4 text-ink-500" />
            </Dialog.Close>
          </div>
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + '/')
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    active ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-surface-100'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                  {href === '/notifications' && unreadCount > 0 && (
                    <span className="ml-auto bg-brand-500 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
          <div className="p-3 border-t border-surface-200">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-danger-700 hover:bg-danger-50"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
