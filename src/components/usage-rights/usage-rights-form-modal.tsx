'use client'
import { useState, useEffect, useMemo } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea, Select } from '@/components/ui/input'
import { createUsageRights, updateUsageRights, type UsageRightsInput } from '@/lib/actions/usage-rights'
import { USAGE_RIGHTS_SCOPE_CONFIG, formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { UsageRights, UsageRightsScope } from '@/types'

interface DealOption {
  id: string
  brand_name: string
  campaign_name: string | null
}

interface DeliverableOption {
  id: string
  deal_id: string
  title: string
}

interface UsageRightsFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  grant?: UsageRights | null
  deals: DealOption[]
  deliverables: DeliverableOption[]
  defaultDealId?: string
  onSaved?: (grant: UsageRights) => void
}

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = (defaultDealId?: string): UsageRightsInput => ({
  deal_id: defaultDealId || '',
  deliverable_id: null,
  scope: 'organic',
  description: '',
  start_date: today(),
  duration_days: 90,
  is_perpetual: false,
  notes: '',
})

export function UsageRightsFormModal({
  open, onOpenChange, grant, deals, deliverables, defaultDealId, onSaved,
}: UsageRightsFormModalProps) {
  const [form, setForm] = useState<UsageRightsInput>(emptyForm(defaultDealId))
  const [scopeTouched, setScopeTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const isEdit = !!grant

  useEffect(() => {
    if (grant) {
      setForm({
        deal_id: grant.deal_id,
        deliverable_id: grant.deliverable_id || null,
        scope: grant.scope,
        description: grant.description || '',
        start_date: grant.start_date,
        duration_days: grant.duration_days,
        is_perpetual: grant.is_perpetual,
        notes: grant.notes || '',
      })
      setScopeTouched(true) // editing an existing grant always has a real scope already
    } else {
      setForm(emptyForm(defaultDealId))
      setScopeTouched(false)
    }
  }, [grant, defaultDealId, open])

  function update<K extends keyof UsageRightsInput>(key: K, value: UsageRightsInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  // Deliverable picker only ever shows deliverables belonging to the
  // currently-selected deal — prevents cross-deal mismatches at the UI
  // level even though the database doesn't enforce this relationship.
  const scopedDeliverables = useMemo(
    () => deliverables.filter((d) => d.deal_id === form.deal_id),
    [deliverables, form.deal_id]
  )

  // Live-calculated expiry preview, shown before saving so the user can
  // confirm the math before committing — same expectation set by the
  // invoice form's live totals preview.
  const previewExpiry = useMemo(() => {
    if (form.is_perpetual) return null
    if (!form.start_date || !form.duration_days) return null
    const d = new Date(form.start_date)
    d.setDate(d.getDate() + form.duration_days)
    return d.toISOString().slice(0, 10)
  }, [form.start_date, form.duration_days, form.is_perpetual])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.deal_id) {
      toast.error('Select which deal this grant belongs to.')
      return
    }
    if (!scopeTouched) {
      toast.error('Select a usage scope.')
      return
    }
    if (!form.is_perpetual && (!form.duration_days || form.duration_days <= 0)) {
      toast.error('Enter a duration of at least 1 day, or mark this as perpetual.')
      return
    }
    if (!form.start_date) {
      toast.error('Start date is required.')
      return
    }

    setLoading(true)
    const result = isEdit && grant
      ? await updateUsageRights(grant.id, form)
      : await createUsageRights(form)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Usage rights updated' : 'Usage rights grant added')
    onOpenChange(false)
    if (result.data) onSaved?.(result.data)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit usage rights' : 'New usage rights grant'}
      description={isEdit ? 'Update how long this brand can use the content.' : 'Log how long a brand is allowed to use content from this deal.'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Deal *</Label>
          <Select
            value={form.deal_id}
            onChange={(e) => update('deal_id', e.target.value)}
            disabled={!!defaultDealId}
          >
            <option value="">Select a deal</option>
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                {d.brand_name}{d.campaign_name ? ` — ${d.campaign_name}` : ''}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Deliverable (optional)</Label>
          <Select
            value={form.deliverable_id || ''}
            onChange={(e) => update('deliverable_id', e.target.value || null)}
            disabled={!form.deal_id}
          >
            <option value="">Whole deal (not tied to one deliverable)</option>
            {scopedDeliverables.map((d) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Usage scope *</Label>
          <div className="grid grid-cols-2 gap-2 mt-1">
            {(Object.entries(USAGE_RIGHTS_SCOPE_CONFIG) as [UsageRightsScope, { label: string; description: string; color: string }][]).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => { update('scope', key); setScopeTouched(true) }}
                className={`flex flex-col items-start gap-0.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
                  scopeTouched && form.scope === key
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-surface-200 hover:border-surface-300'
                }`}
              >
                <span className="text-sm font-medium text-ink-900">{cfg.label}</span>
                <span className="text-xs text-ink-500 leading-snug">{cfg.description}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-xl border border-surface-200 cursor-pointer hover:bg-surface-50">
          <input
            type="checkbox"
            checked={form.is_perpetual}
            onChange={(e) => update('is_perpetual', e.target.checked)}
            className="w-4 h-4 rounded accent-brand-500"
          />
          <span className="text-sm text-ink-700">Perpetual — no expiry, the brand can use this forever</span>
        </label>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Start date</Label>
            <Input type="date" value={form.start_date} onChange={(e) => update('start_date', e.target.value)} />
          </div>
          <div>
            <Label>Duration (days)</Label>
            <Input
              type="number"
              min="1"
              step="1"
              value={form.duration_days}
              onChange={(e) => update('duration_days', parseInt(e.target.value, 10) || 0)}
              disabled={form.is_perpetual}
              placeholder="90"
            />
          </div>
        </div>

        {!form.is_perpetual && previewExpiry && (
          <div className="text-xs text-ink-500 bg-surface-50 border border-surface-200 rounded-xl px-3 py-2">
            This usage right will expire on <span className="font-medium text-ink-900">{formatDate(previewExpiry)}</span>
          </div>
        )}

        <div>
          <Label>Notes</Label>
          <Textarea
            value={form.notes || ''}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Any agreed terms, renewal conversations, etc."
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">
            Cancel
          </Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">
            {isEdit ? 'Save changes' : 'Add grant'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
