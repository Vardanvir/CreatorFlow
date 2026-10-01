'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea, Select } from '@/components/ui/input'
import { createDeliverable, updateDeliverable, type DeliverableInput } from '@/lib/actions/deliverables'
import { DELIVERABLE_STATUS_CONFIG, DELIVERABLE_TYPES, PLATFORMS } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Deliverable, DeliverableStatus } from '@/types'

interface DealOption {
  id: string
  brand_name: string
  campaign_name: string | null
}

interface DeliverableFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deliverable?: Deliverable | null
  deals: DealOption[]
  defaultDealId?: string
  onSaved?: (deliverable: Deliverable) => void
}

const emptyForm: DeliverableInput = {
  deal_id: '',
  title: '',
  description: '',
  type: DELIVERABLE_TYPES[0],
  platform: '',
  status: 'pending',
  due_date: '',
  notes: '',
}

export function DeliverableFormModal({
  open, onOpenChange, deliverable, deals, defaultDealId, onSaved,
}: DeliverableFormModalProps) {
  const [form, setForm] = useState<DeliverableInput>(emptyForm)
  const [loading, setLoading] = useState(false)
  const isEdit = !!deliverable

  useEffect(() => {
    if (deliverable) {
      setForm({
        deal_id: deliverable.deal_id,
        title: deliverable.title,
        description: deliverable.description || '',
        type: deliverable.type,
        platform: deliverable.platform || '',
        status: deliverable.status,
        due_date: deliverable.due_date || '',
        notes: deliverable.notes || '',
      })
    } else {
      setForm({ ...emptyForm, deal_id: defaultDealId || deals[0]?.id || '' })
    }
  }, [deliverable, defaultDealId, open, deals])

  function update<K extends keyof DeliverableInput>(key: K, value: DeliverableInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.deal_id) {
      toast.error('Select which deal this belongs to.')
      return
    }
    if (!form.title.trim()) {
      toast.error('Title is required.')
      return
    }

    setLoading(true)
    const result = isEdit && deliverable
      ? await updateDeliverable(deliverable.id, form)
      : await createDeliverable(form)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Deliverable updated' : 'Deliverable added')
    onOpenChange(false)
    if (result.data) onSaved?.(result.data)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit deliverable' : 'New deliverable'}
      description={isEdit ? 'Update what\'s owed for this deal.' : 'Add a piece of content owed as part of a deal.'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Deal *</Label>
          <Select value={form.deal_id} onChange={(e) => update('deal_id', e.target.value)} disabled={!!defaultDealId}>
            <option value="">Select a deal</option>
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                {d.brand_name}{d.campaign_name ? ` — ${d.campaign_name}` : ''}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="e.g. Instagram Reel — unboxing"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Type</Label>
            <Select value={form.type} onChange={(e) => update('type', e.target.value)}>
              {DELIVERABLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label>Platform</Label>
            <Select value={form.platform || ''} onChange={(e) => update('platform', e.target.value)}>
              <option value="">Select platform</option>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Status</Label>
            <Select value={form.status} onChange={(e) => update('status', e.target.value as DeliverableStatus)}>
              {Object.entries(DELIVERABLE_STATUS_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>{cfg.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Due date</Label>
            <Input type="date" value={form.due_date || ''} onChange={(e) => update('due_date', e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Notes</Label>
          <Textarea
            value={form.notes || ''}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Brief, requirements, feedback..."
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">
            Cancel
          </Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">
            {isEdit ? 'Save changes' : 'Add deliverable'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
