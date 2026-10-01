'use client'
import { useState, useEffect } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Plus, Users, Building2, User2, Wallet } from 'lucide-react'
import { MemberRow } from '@/components/settings/member-row'
import { InviteMemberModal } from '@/components/settings/invite-member-modal'
import { WorkspaceProfileForm } from '@/components/settings/workspace-profile-form'
import { PaymentDetailsForm } from '@/components/settings/payment-details-form'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { fetchWorkspaceMembers, removeMember } from '@/lib/actions/members'
import { useWorkspace } from '@/hooks/use-workspace'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { WorkspaceMember, WorkspaceRole } from '@/types'

export default function SettingsPage() {
  const { workspace, profile, role } = useWorkspace()
  const [tab, setTab] = useState<'workspace' | 'payments' | 'team'>('workspace')
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [removingMember, setRemovingMember] = useState<WorkspaceMember | null>(null)

  const canManageTeam = role === 'owner' || role === 'admin'
  const canManageWorkspace = role === 'owner' || role === 'admin'

  useEffect(() => {
    loadMembers()
  }, [])

  async function loadMembers() {
    setLoading(true)
    const result = await fetchWorkspaceMembers()
    if (result.error) {
      toast.error(result.error)
    } else {
      setMembers(result.data)
    }
    setLoading(false)
  }

  function handleInvited(member: WorkspaceMember) {
    setMembers((prev) => [...prev, member])
  }

  function handleRoleChanged(id: string, newRole: WorkspaceRole) {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role: newRole } : m)))
  }

  async function handleRemove() {
    if (!removingMember) return
    const result = await removeMember(removingMember.id)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Member removed')
    setMembers((prev) => prev.filter((m) => m.id !== removingMember.id))
    setRemovingMember(null)
  }

  return (
    <>
      <Topbar title="Settings" />

      <div className="p-4 md:p-6 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center">
            {workspace?.type === 'agency' ? (
              <Building2 className="w-4.5 h-4.5 text-brand-600" />
            ) : (
              <User2 className="w-4.5 h-4.5 text-brand-600" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink-900">{workspace?.name || 'Workspace'}</h2>
            <p className="text-sm text-ink-500">{workspace?.type === 'agency' ? 'Agency workspace' : 'Creator workspace'}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 border-b border-surface-200 mb-5">
          {[
            { key: 'workspace', label: 'Workspace', icon: Building2 },
            { key: 'payments', label: 'Payments', icon: Wallet },
            { key: 'team', label: 'Team', icon: Users },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
                tab === key ? 'border-brand-500 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-700'
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {tab === 'workspace' && <WorkspaceProfileForm canManage={canManageWorkspace} />}

        {tab === 'payments' && <PaymentDetailsForm canManage={canManageWorkspace} />}

        {tab === 'team' && (
          <>
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-ink-500" />
                  <h3 className="text-sm font-semibold text-ink-900">Team members</h3>
                </div>
                {canManageTeam && (
                  <Button size="sm" onClick={() => setInviteOpen(true)}>
                    <Plus className="w-3.5 h-3.5" /> Invite member
                  </Button>
                )}
              </div>

              <div className="p-5">
                {loading ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : members.length === 0 ? (
                  <p className="text-sm text-ink-500 text-center py-6">No team members yet.</p>
                ) : (
                  <div className="space-y-2">
                    {members.map((member) => (
                      <MemberRow
                        key={member.id}
                        member={member}
                        canManage={canManageTeam}
                        isSelf={member.user_id === profile?.id}
                        onRoleChanged={handleRoleChanged}
                        onRemove={() => setRemovingMember(member)}
                      />
                    ))}
                  </div>
                )}

                {!canManageTeam && (
                  <p className="text-xs text-ink-300 mt-4 text-center">
                    Only workspace owners and admins can invite or manage team members.
                  </p>
                )}
              </div>
            </div>

            <p className="text-xs text-ink-300 mt-4">
              Invites work for people who already have a CreatorFlow account. If someone doesn't have one yet, ask them to sign up first, then invite them by the same email.
            </p>
          </>
        )}
      </div>

      <InviteMemberModal open={inviteOpen} onOpenChange={setInviteOpen} onInvited={handleInvited} />

      <ConfirmDialog
        open={!!removingMember}
        onOpenChange={(open) => !open && setRemovingMember(null)}
        title="Remove this team member?"
        description={`${removingMember?.profiles?.full_name || removingMember?.profiles?.email || 'This person'} will lose access to this workspace immediately.`}
        confirmLabel="Remove"
        onConfirm={handleRemove}
      />
    </>
  )
}
