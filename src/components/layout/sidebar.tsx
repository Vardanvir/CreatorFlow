'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutGrid, Briefcase, ListChecks, Receipt, Wallet, ShieldCheck, FileBarChart,
  Bell, Settings, ChevronDown, LogOut, Building2, User2
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/hooks/use-workspace'
import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/deals', label: 'Deals', icon: Briefcase },
  { href: '/deliverables', label: 'Deliverables', icon: ListChecks },
  { href: '/invoices', label: 'Invoices', icon: Receipt },
  { href: '/payments', label: 'Payments', icon: Wallet },
  { href: '/usage-rights', label: 'Usage Rights', icon: ShieldCheck },
  { href: '/reports', label: 'Reports', icon: FileBarChart },
]

export function Sidebar({ unreadCount = 0 }: { unreadCount?: number }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { workspace, profile } = useWorkspace()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="hidden md:flex flex-col w-60 h-screen sticky top-0 bg-surface-0 border-r border-surface-200">
      <div className="flex items-center gap-2 px-5 h-16 border-b border-surface-200">
        <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-xs">C</span>
        </div>
        <span className="font-semibold text-ink-900 text-sm truncate">CreatorFlow</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                active ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-surface-100 hover:text-ink-700'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          )
        })}

        <div className="h-px bg-surface-200 my-3" />

        <Link
          href="/notifications"
          className={cn(
            'flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors relative',
            pathname === '/notifications' ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-surface-100 hover:text-ink-700'
          )}
        >
          <Bell className="w-4 h-4" />
          Notifications
          {unreadCount > 0 && (
            <span className="ml-auto bg-brand-500 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
            pathname.startsWith('/settings') ? 'bg-brand-50 text-brand-700' : 'text-ink-500 hover:bg-surface-100 hover:text-ink-700'
          )}
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </nav>

      <div className="p-3 border-t border-surface-200">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-surface-100 transition-colors text-left">
              <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
                {workspace?.type === 'agency'
                  ? <Building2 className="w-4 h-4 text-brand-600" />
                  : <User2 className="w-4 h-4 text-brand-600" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-ink-900 truncate">{workspace?.name || 'My Workspace'}</div>
                <div className="text-xs text-ink-300 truncate">{profile?.email}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-ink-300 shrink-0" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={6}
              className="min-w-[220px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50"
            >
              <DropdownMenu.Item asChild>
                <Link href="/settings" className="flex items-center gap-2 px-3 py-2 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none">
                  <Settings className="w-4 h-4" /> Workspace settings
                </Link>
              </DropdownMenu.Item>
              <div className="h-px bg-surface-200 my-1" />
              <DropdownMenu.Item
                onSelect={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none"
              >
                <LogOut className="w-4 h-4" /> Log out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </aside>
  )
}
