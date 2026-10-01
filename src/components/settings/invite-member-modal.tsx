'use client'
import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { inviteMemberByEmail } from '@/lib/actions/members'
import toast from 'react-hot-toast'
import type { WorkspaceMember, WorkspaceRole } from '@/types'

interface InviteMemberModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInvited?: (member: WorkspaceMember) => void
}

export function InviteMemberModal({ open, onOpenChange, onInvited }: InviteMemberModalProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('member')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Enter an email address.')
      return
    }

    setLoading(true)
    const result = await inviteMemberByEmail(email.trim(), role)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(`${email} added to your workspace`)
    setEmail('')
    setRole('member')
    onOpenChange(false)
    if (result.data) onInvited?.(result.data)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Invite a team member"
      description="They'll need a CreatorFlow account with this email already set up."
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Email address</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@example.com"
            required
          />
        </div>

        <div>
          <Label>Role</Label>
          <Select value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)}>
            <option value="member">Member — can view and manage deals</option>
            <option value="admin">Admin — can also manage team and workspace settings</option>
          </Select>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">
            Cancel
          </Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">
            Send invite
          </Button>
        </div>
      </form>
    </Modal>
  )
}
