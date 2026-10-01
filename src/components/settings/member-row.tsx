'use client'
import { Badge } from '@/components/ui/badge'
import { ChevronDown, MoreVertical, User2 } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
import { updateMemberRole } from '@/lib/actions/members'
import toast from 'react-hot-toast'
import type { WorkspaceMember, WorkspaceRole } from '@/types'

const ROLE_CONFIG: Record<WorkspaceRole, { label: string; color: string }> = {
  owner: { label: 'Owner', color: 'bg-brand-50 text-brand-700' },
  admin: { label: 'Admin', color: 'bg-violet-50 text-violet-700' },
  member: { label: 'Member', color: 'bg-ink-100 text-ink-500' },
}

interface MemberRowProps {
  member: WorkspaceMember
  canManage: boolean
  isSelf: boolean
  onRoleChanged: (id: string, role: WorkspaceRole) => void
  onRemove: () => void
}

export function MemberRow({ member, canManage, isSelf, onRoleChanged, onRemove }: MemberRowProps) {
  const config = ROLE_CONFIG[member.role]
  const profile = member.profiles

  async function handleRoleChange(role: WorkspaceRole) {
    const result = await updateMemberRole(member.id, role)
    if (result.error) {
      toast.error(result.error)
      return
    }
    onRoleChanged(member.id, role)
    toast.success(`Role updated to ${ROLE_CONFIG[role].label}`)
  }

  // Owners can't be demoted or removed from this UI — there should always
  // be exactly one owner, and changing that is a more sensitive action than
  // a routine team-management screen should casually allow.
  const canChangeThisMembersRole = canManage && member.role !== 'owner' && !isSelf

  return (
    <div className="flex items-center gap-3 p-4 bg-surface-0 border border-surface-200 rounded-xl">
      <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
        <User2 className="w-4 h-4 text-brand-600" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-ink-900 truncate">
          {profile?.full_name || profile?.email || 'Unknown'}
          {isSelf && <span className="text-ink-300 font-normal"> (you)</span>}
        </div>
        {profile?.email && <div className="text-xs text-ink-500 truncate">{profile.email}</div>}
      </div>

      {canChangeThisMembersRole ? (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="shrink-0">
              <Badge className={cn(config.color, 'cursor-pointer hover:opacity-80 gap-1')}>
                {config.label} <ChevronDown className="w-3 h-3" />
              </Badge>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
              {(['admin', 'member'] as WorkspaceRole[]).map((r) => (
                <DropdownMenu.Item
                  key={r}
                  onSelect={() => handleRoleChange(r)}
                  className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none"
                >
                  {ROLE_CONFIG[r].label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      ) : (
        <Badge className={cn(config.color, 'shrink-0')}>{config.label}</Badge>
      )}

      {canManage && member.role !== 'owner' && !isSelf && (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="p-1.5 rounded-md hover:bg-surface-100 shrink-0">
              <MoreVertical className="w-4 h-4 text-ink-300" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
              <DropdownMenu.Item onSelect={onRemove} className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none">
                Remove from workspace
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  )
}
