'use client'
import { Sidebar } from '@/components/layout/sidebar'
import { WorkspaceProvider } from '@/hooks/use-workspace'
import { useUnreadNotifications } from '@/hooks/use-unread-notifications'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { unreadCount } = useUnreadNotifications()

  return (
    <WorkspaceProvider>
      <div className="flex min-h-screen bg-surface-50">
        <Sidebar unreadCount={unreadCount} />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </WorkspaceProvider>
  )
}
