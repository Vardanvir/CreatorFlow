'use client'
import { useState, useEffect, useCallback } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea, Select } from '@/components/ui/input'
import { createInvoice, updateInvoice, type InvoiceInput } from '@/lib/actions/invoices'
import { formatCurrency } from '@/lib/utils'
import { useWorkspace } from '@/hooks/use-workspace'
import toast from 'react-hot-toast'
import { Plus, Trash2 } from 'lucide-react'
import type { Invoice, InvoiceLineItem } from '@/types'

interface DealOption { id: string; brand_name: string; campaign_name: string | null; brand_contact_name: string | null; brand_contact_email: string | null }

interface InvoiceFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoice?: Invoice | null
  deals: DealOption[]
  defaultDealId?: string | null
  onSaved?: (invoice: Invoice) => void
}

const emptyLineItem = (): InvoiceLineItem => ({ description: '', quantity: 1, rate: 0, amount: 0 })

const today = () => new Date().toISOString().slice(0, 10)
const plus7 = () => {
  const d = new Date(); d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}

export function InvoiceFormModal({ open, onOpenChange, invoice, deals, defaultDealId, onSaved }: InvoiceFormModalProps) {
  const { workspace } = useWorkspace()
  const isEdit = !!invoice
  const [loading, setLoading] = useState(false)

  const [dealId, setDealId] = useState(defaultDealId || '')

  // "From" — the creator/agency's own business details. Pre-filled from
  // workspace settings but kept visible and editable per-invoice, since a
  // creator may want to bill under a slightly different name/address than
  // their default workspace profile, or correct a typo without changing
  // their global settings.
  const [billFromName, setBillFromName] = useState('')
  const [billFromAddress, setBillFromAddress] = useState('')
  const [billFromPan, setBillFromPan] = useState('')
  const [billFromGst, setBillFromGst] = useState('')

  const [billToName, setBillToName] = useState('')
  const [billToEmail, setBillToEmail] = useState('')
  const [billToAddress, setBillToAddress] = useState('')
  const [billToGst, setBillToGst] = useState('')
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([emptyLineItem()])
  const [gstApplicable, setGstApplicable] = useState(false)
  const [gstMode, setGstMode] = useState<'exclusive' | 'inclusive'>('exclusive')
  const [gstRate, setGstRate] = useState(18)
  const [useIgst, setUseIgst] = useState(true)
  const [currency, setCurrency] = useState('INR')
  const [issuedDate, setIssuedDate] = useState(today())
  const [dueDate, setDueDate] = useState(plus7())
  const [paymentTerms, setPaymentTerms] = useState('Due within 7 days of receipt')
  const [notes, setNotes] = useState('')

  // Auto-fill bill-to when a deal is selected
  useEffect(() => {
    if (!dealId || isEdit) return
    const deal = deals.find(d => d.id === dealId)
    if (deal) {
      setBillToName(deal.brand_contact_name || deal.brand_name)
      setBillToEmail(deal.brand_contact_email || '')
    }
  }, [dealId, deals, isEdit])

  // Pre-fill from invoice when editing
  useEffect(() => {
    if (!open) return
    if (invoice) {
      setDealId(invoice.deal_id || '')
      setBillFromName(invoice.bill_from_name || '')
      setBillFromAddress(invoice.bill_from_address || '')
      setBillFromPan(invoice.bill_from_pan || '')
      setBillFromGst(invoice.bill_from_gst || '')
      setBillToName(invoice.bill_to_name)
      setBillToEmail(invoice.bill_to_email || '')
      setBillToAddress(invoice.bill_to_address || '')
      setBillToGst(invoice.bill_to_gst_number || '')
      setLineItems(invoice.line_items.length > 0 ? invoice.line_items : [emptyLineItem()])
      setGstApplicable(invoice.gst_applicable)
      setGstMode('exclusive') // existing invoices already have totals computed; edits continue exclusive-style recalculation
      setGstRate(invoice.gst_rate)
      setUseIgst(invoice.igst_amount > 0)
      setCurrency(invoice.currency)
      setIssuedDate(invoice.issued_date)
      setDueDate(invoice.due_date)
      setPaymentTerms(invoice.payment_terms || '')
      setNotes(invoice.notes || '')
    } else {
      setDealId(defaultDealId || '')
      setBillFromName(workspace?.legal_name || workspace?.name || '')
      setBillFromAddress([workspace?.address_line1, workspace?.address_line2, workspace?.city, workspace?.state, workspace?.pincode].filter(Boolean).join(', '))
      setBillFromPan(workspace?.pan_number || '')
      setBillFromGst(workspace?.gst_registered ? (workspace?.gst_number || '') : '')
      setBillToName(''); setBillToEmail(''); setBillToAddress(''); setBillToGst('')
      setLineItems([emptyLineItem()])
      setGstApplicable(workspace?.gst_registered || false)
      setGstMode('exclusive')
      setGstRate(18); setUseIgst(true); setCurrency(workspace?.default_currency || 'INR')
      setIssuedDate(today()); setDueDate(plus7())
      setPaymentTerms('Due within 7 days of receipt'); setNotes('')
    }
  }, [open, invoice, defaultDealId, workspace])

  function updateLineItem(idx: number, field: keyof InvoiceLineItem, value: string | number) {
    setLineItems(prev => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: value }
      if (field === 'quantity' || field === 'rate') {
        next[idx].amount = Math.round(next[idx].quantity * next[idx].rate * 100) / 100
      }
      return next
    })
  }

  function addLineItem() { setLineItems(prev => [...prev, emptyLineItem()]) }
  function removeLineItem(idx: number) { setLineItems(prev => prev.filter((_, i) => i !== idx)) }

  const lineItemSum = lineItems.reduce((s, li) => s + li.amount, 0)
  // Exclusive: lineItemSum is the subtotal, tax is added on top.
  // Inclusive: lineItemSum already contains GST, so we back it out.
  const subtotal = gstApplicable && gstMode === 'inclusive'
    ? Math.round((lineItemSum / (1 + gstRate / 100)) * 100) / 100
    : lineItemSum
  const taxAmount = gstApplicable
    ? (gstMode === 'inclusive' ? Math.round((lineItemSum - subtotal) * 100) / 100 : Math.round(subtotal * (gstRate / 100) * 100) / 100)
    : 0
  const total = gstApplicable && gstMode === 'inclusive' ? lineItemSum : subtotal + taxAmount
  const cgst = !useIgst && gstApplicable ? Math.round(taxAmount / 2 * 100) / 100 : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!billFromName.trim()) { toast.error('Your business/creator name is required.'); return }
    if (!billToName.trim()) { toast.error('Bill-to name is required.'); return }
    if (lineItems.length === 0 || lineItems.every(li => !li.description.trim())) {
      toast.error('Add at least one line item with a description.'); return
    }

    const payload: InvoiceInput = {
      deal_id: dealId || null,
      bill_to_name: billToName,
      bill_to_email: billToEmail || null,
      bill_to_address: billToAddress || null,
      bill_to_gst_number: billToGst || null,
      bill_from_name: billFromName,
      bill_from_address: billFromAddress || null,
      bill_from_pan: billFromPan || null,
      bill_from_gst: billFromGst || null,
      line_items: lineItems.filter(li => li.description.trim()),
      gst_applicable: gstApplicable,
      gst_inclusive: gstMode === 'inclusive',
      gst_rate: gstRate,
      use_igst: useIgst,
      currency,
      issued_date: issuedDate,
      due_date: dueDate,
      payment_terms: paymentTerms || null,
      notes: notes || null,
    }

    setLoading(true)
    const result = isEdit && invoice
      ? await updateInvoice(invoice.id, payload)
      : await createInvoice(payload)
    setLoading(false)

    if (result.error) { toast.error(result.error); return }
    toast.success(isEdit ? 'Invoice updated' : 'Invoice created')
    onOpenChange(false)
    if (result.data) onSaved?.(result.data)
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={isEdit ? 'Edit invoice' : 'New invoice'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Deal + Bill-to */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Deal (optional)</Label>
            <Select value={dealId} onChange={e => setDealId(e.target.value)}>
              <option value="">No deal linked</option>
              {deals.map(d => <option key={d.id} value={d.id}>{d.brand_name}{d.campaign_name ? ` — ${d.campaign_name}` : ''}</option>)}
            </Select>
          </div>
          <div>
            <Label>Currency</Label>
            <Select value={currency} onChange={e => setCurrency(e.target.value)}>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </Select>
          </div>
        </div>

        <div className="border border-surface-200 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">From (your business details)</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Business / creator name *</Label>
              <Input value={billFromName} onChange={e => setBillFromName(e.target.value)} placeholder="Riya Creates" required />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={billFromAddress} onChange={e => setBillFromAddress(e.target.value)} placeholder="Mumbai, Maharashtra" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>PAN</Label>
              <Input value={billFromPan} onChange={e => setBillFromPan(e.target.value.toUpperCase())} placeholder="ABCDE1234F" maxLength={10} />
            </div>
            <div>
              <Label>GST number</Label>
              <Input value={billFromGst} onChange={e => setBillFromGst(e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5" maxLength={15} />
            </div>
          </div>
        </div>

        <div className="border border-surface-200 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-ink-500 uppercase tracking-wide">Bill to</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Brand / contact name *</Label>
              <Input value={billToName} onChange={e => setBillToName(e.target.value)} placeholder="Nykaa Beauty" required />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={billToEmail} onChange={e => setBillToEmail(e.target.value)} placeholder="payments@brand.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Address</Label>
              <Input value={billToAddress} onChange={e => setBillToAddress(e.target.value)} placeholder="Mumbai, Maharashtra" />
            </div>
            <div>
              <Label>Brand GST number</Label>
              <Input value={billToGst} onChange={e => setBillToGst(e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5" maxLength={15} />
            </div>
          </div>
        </div>

        {/* Line items */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label className="mb-0">Line items *</Label>
            <Button type="button" variant="ghost" size="sm" onClick={addLineItem}>
              <Plus className="w-3.5 h-3.5" /> Add item
            </Button>
          </div>
          {gstApplicable && gstMode === 'inclusive' && (
            <p className="text-xs text-ink-500 mb-2">Rates below already include GST — tax will be calculated backward from the total.</p>
          )}
          <div className="border border-surface-200 rounded-xl overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-surface-50 text-xs text-ink-500 font-medium uppercase tracking-wide border-b border-surface-200">
              <span className="col-span-5">Description</span>
              <span className="col-span-2 text-right">Qty</span>
              <span className="col-span-2 text-right">Rate</span>
              <span className="col-span-2 text-right">Amount</span>
              <span className="col-span-1" />
            </div>
            {lineItems.map((li, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-surface-100 last:border-0 items-center">
                <input
                  className="col-span-5 input text-sm py-1.5"
                  value={li.description}
                  onChange={e => updateLineItem(idx, 'description', e.target.value)}
                  placeholder="e.g. Instagram Reel — June campaign"
                />
                <input
                  type="number" min="1" step="0.5"
                  className="col-span-2 input text-sm py-1.5 text-right"
                  value={li.quantity}
                  onChange={e => updateLineItem(idx, 'quantity', parseFloat(e.target.value) || 0)}
                />
                <input
                  type="number" min="0" step="100"
                  className="col-span-2 input text-sm py-1.5 text-right"
                  value={li.rate}
                  onChange={e => updateLineItem(idx, 'rate', parseFloat(e.target.value) || 0)}
                />
                <div className="col-span-2 text-right text-sm font-medium text-ink-900 pr-1">
                  {formatCurrency(li.amount, currency)}
                </div>
                <button type="button" onClick={() => removeLineItem(idx)} disabled={lineItems.length === 1}
                  className="col-span-1 flex justify-center text-ink-300 hover:text-danger-500 disabled:opacity-30">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* GST section */}
        <div className="border border-surface-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={gstApplicable} onChange={e => setGstApplicable(e.target.checked)} className="w-4 h-4 rounded accent-brand-500" />
              <span className="text-sm font-medium text-ink-700">Apply GST</span>
            </label>
            {gstApplicable && (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-ink-500 cursor-pointer">
                  <input type="radio" checked={useIgst} onChange={() => setUseIgst(true)} className="accent-brand-500" />
                  IGST (interstate)
                </label>
                <label className="flex items-center gap-1.5 text-sm text-ink-500 cursor-pointer">
                  <input type="radio" checked={!useIgst} onChange={() => setUseIgst(false)} className="accent-brand-500" />
                  CGST + SGST (intrastate)
                </label>
              </div>
            )}
          </div>
          {gstApplicable && (
            <div className="flex items-center gap-3 flex-wrap">
              <Label className="mb-0 whitespace-nowrap">GST rate</Label>
              <Select value={gstRate} onChange={e => setGstRate(Number(e.target.value))} className="w-24">
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </Select>
              <div className="flex items-center gap-3 ml-2">
                <label className="flex items-center gap-1.5 text-sm text-ink-500 cursor-pointer">
                  <input type="radio" checked={gstMode === 'exclusive'} onChange={() => setGstMode('exclusive')} className="accent-brand-500" />
                  GST excluded (add on top)
                </label>
                <label className="flex items-center gap-1.5 text-sm text-ink-500 cursor-pointer">
                  <input type="radio" checked={gstMode === 'inclusive'} onChange={() => setGstMode('inclusive')} className="accent-brand-500" />
                  GST included (in rates)
                </label>
              </div>
            </div>
          )}
          {/* Totals */}
          <div className="pt-2 border-t border-surface-100 space-y-1.5 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>{gstApplicable && gstMode === 'inclusive' ? 'Subtotal (excl. GST, calculated)' : 'Subtotal'}</span>
              <span>{formatCurrency(subtotal, currency)}</span>
            </div>
            {gstApplicable && useIgst && <div className="flex justify-between text-ink-500"><span>IGST ({gstRate}%)</span><span>{formatCurrency(taxAmount, currency)}</span></div>}
            {gstApplicable && !useIgst && <>
              <div className="flex justify-between text-ink-500"><span>CGST ({gstRate / 2}%)</span><span>{formatCurrency(cgst, currency)}</span></div>
              <div className="flex justify-between text-ink-500"><span>SGST ({gstRate / 2}%)</span><span>{formatCurrency(cgst, currency)}</span></div>
            </>}
            <div className="flex justify-between font-semibold text-ink-900 text-base pt-1 border-t border-surface-200"><span>Total</span><span>{formatCurrency(total, currency)}</span></div>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Issue date</Label><Input type="date" value={issuedDate} onChange={e => setIssuedDate(e.target.value)} /></div>
          <div><Label>Due date</Label><Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></div>
        </div>

        <div><Label>Payment terms</Label><Input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} placeholder="Due within 7 days of receipt" /></div>
        <div><Label>Notes</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Bank details, reference numbers, thank you note..." /></div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">{isEdit ? 'Save changes' : 'Create invoice'}</Button>
        </div>
      </form>
    </Modal>
  )
}
