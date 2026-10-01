'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea, Select } from '@/components/ui/input'
import { createDeal, updateDeal, type DealInput } from '@/lib/actions/deals'
import { DEAL_PIPELINE, DEAL_STATUS_CONFIG, PLATFORMS } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Deal, DealStatus } from '@/types'

interface DealFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deal?: Deal | null
  defaultStatus?: DealStatus
  onSaved?: (deal: Deal) => void
}

const emptyForm: DealInput = {
  brand_name: '',
  campaign_name: '',
  brand_contact_name: '',
  brand_contact_email: '',
  platform: '',
  deal_value: 0,
  currency: 'INR',
  status: 'lead',
  start_date: '',
  end_date: '',
  notes: '',
}

export function DealFormModal({ open, onOpenChange, deal, defaultStatus, onSaved }: DealFormModalProps) {
  const [form, setForm] = useState<DealInput>(emptyForm)
  const [loading, setLoading] = useState(false)
  const isEdit = !!deal

  useEffect(() => {
    if (deal) {
      setForm({
        brand_name: deal.brand_name,
        campaign_name: deal.campaign_name || '',
        brand_contact_name: deal.brand_contact_name || '',
        brand_contact_email: deal.brand_contact_email || '',
        platform: deal.platform || '',
        deal_value: deal.deal_value,
        currency: deal.currency || 'INR',
        status: deal.status,
        start_date: deal.start_date || '',
        end_date: deal.end_date || '',
        notes: deal.notes || '',
      })
    } else {
      setForm({ ...emptyForm, status: defaultStatus || 'lead' })
    }
  }, [deal, defaultStatus, open])

  function update<K extends keyof DealInput>(key: K, value: DealInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.brand_name.trim()) {
      toast.error('Brand name is required.')
      return
    }
    if (form.deal_value < 0) {
      toast.error('Deal value can\'t be negative.')
      return
    }

    setLoading(true)
    const result = isEdit && deal
      ? await updateDeal(deal.id, form)
      : await createDeal(form)
    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Deal updated' : 'Deal created')
    onOpenChange(false)
    if (result.data) onSaved?.(result.data)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit deal' : 'New deal'}
      description={isEdit ? 'Update the details of this brand deal.' : 'Add a new brand collaboration to your pipeline.'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Brand name *</Label>
            <Input
              value={form.brand_name}
              onChange={(e) => update('brand_name', e.target.value)}
              placeholder="e.g. Nykaa"
              required
            />
          </div>
          <div>
            <Label>Campaign name</Label>
            <Input
              value={form.campaign_name || ''}
              onChange={(e) => update('campaign_name', e.target.value)}
              placeholder="e.g. Summer Glow Launch"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Contact name</Label>
            <Input
              value={form.brand_contact_name || ''}
              onChange={(e) => update('brand_contact_name', e.target.value)}
              placeholder="e.g. Aditi Rao"
            />
          </div>
          <div>
            <Label>Contact email</Label>
            <Input
              type="email"
              value={form.brand_contact_email || ''}
              onChange={(e) => update('brand_contact_email', e.target.value)}
              placeholder="aditi@brand.com"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Platform</Label>
            <Select value={form.platform || ''} onChange={(e) => update('platform', e.target.value)}>
              <option value="">Select platform</option>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
          <div>
            <Label>Pipeline stage</Label>
            <Select value={form.status} onChange={(e) => update('status', e.target.value as DealStatus)}>
              {DEAL_PIPELINE.map((s) => (
                <option key={s} value={s}>{DEAL_STATUS_CONFIG[s].label}</option>
              ))}
              <option value="cancelled">{DEAL_STATUS_CONFIG.cancelled.label}</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Deal value (₹ INR)</Label>
            <Input
              type="number"
              min="0"
              step="1"
              value={form.deal_value}
              onChange={(e) => update('deal_value', parseFloat(e.target.value) || 0)}
              placeholder="50000"
            />
          </div>
          <div>
            <Label>Currency</Label>
            <Select value={form.currency} onChange={(e) => update('currency', e.target.value)}>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Start date</Label>
            <Input type="date" value={form.start_date || ''} onChange={(e) => update('start_date', e.target.value)} />
          </div>
          <div>
            <Label>Due date</Label>
            <Input type="date" value={form.end_date || ''} onChange={(e) => update('end_date', e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Notes</Label>
          <Textarea
            value={form.notes || ''}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Anything important about this deal..."
          />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">
            Cancel
          </Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">
            {isEdit ? 'Save changes' : 'Create deal'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
