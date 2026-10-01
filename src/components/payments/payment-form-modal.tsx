'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea, Select } from '@/components/ui/input'
import { createPayment, updatePayment, type PaymentInput } from '@/lib/actions/payments'
import { fetchInvoiceOutstandingBalance } from '@/lib/queries/invoices'
import { PAYMENT_METHOD_CONFIG } from '@/lib/utils'
import { formatCurrency } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Payment, PaymentMethod } from '@/types'

interface InvoiceOption {
  id: string
  invoice_number: string
  bill_to_name: string
  total_amount: number
  deals?: { brand_name: string } | null
}

interface PaymentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  payment?: Payment | null
  invoices: InvoiceOption[]
  defaultInvoiceId?: string | null
  onSaved?: (payment: Payment) => void
}

const today = () => new Date().toISOString().slice(0, 10)

export function PaymentFormModal({ open, onOpenChange, payment, invoices, defaultInvoiceId, onSaved }: PaymentFormModalProps) {
  const isEdit = !!payment
  const [loading, setLoading] = useState(false)

  const [invoiceId, setInvoiceId] = useState(defaultInvoiceId || '')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer')
  const [transactionId, setTransactionId] = useState('')
  const [receivedDate, setReceivedDate] = useState(today())
  const [notes, setNotes] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [outstanding, setOutstanding] = useState<{ total: number; received: number; outstanding: number } | null>(null)

  // Fetch real outstanding balance (accounts for prior partial payments)
  // whenever the selected invoice changes, so the form can auto-fill the
  // remaining due amount and warn against overpayment.
  useEffect(() => {
    if (!invoiceId) { setOutstanding(null); return }
    fetchInvoiceOutstandingBalance(invoiceId).then(bal => {
      setOutstanding(bal)
      if (!isEdit) setAmount(bal.outstanding > 0 ? String(bal.outstanding) : String(bal.total))
    })
  }, [invoiceId, isEdit])

  // (Amount auto-fill is handled by the outstanding-balance effect above,
  // which correctly accounts for any prior partial payments on this invoice.)

  useEffect(() => {
    if (!open) return
    if (payment) {
      setInvoiceId(payment.invoice_id)
      setAmount(String(payment.amount))
      setMethod(payment.method)
      setTransactionId(payment.transaction_id || '')
      setReceivedDate(payment.received_date || today())
      setNotes(payment.notes || '')
      setCurrency(payment.currency)
    } else {
      setInvoiceId(defaultInvoiceId || invoices[0]?.id || '')
      setAmount('')
      setMethod('bank_transfer')
      setTransactionId('')
      setReceivedDate(today())
      setNotes('')
      setCurrency('INR')
    }
  }, [open, payment, defaultInvoiceId])

  const selectedInvoice = invoices.find(i => i.id === invoiceId)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!invoiceId) { toast.error('Select which invoice this payment is for.'); return }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) { toast.error('Enter a valid payment amount.'); return }

    if (outstanding && amt > outstanding.outstanding && outstanding.outstanding > 0) {
      const proceed = window.confirm(
        `This amount (${formatCurrency(amt, 'INR')}) is more than the outstanding balance of ${formatCurrency(outstanding.outstanding, 'INR')}. Record it anyway?`
      )
      if (!proceed) return
    }

    const payload: PaymentInput = {
      invoice_id: invoiceId,
      amount: amt,
      currency,
      method,
      status: 'received',
      transaction_id: transactionId || null,
      received_date: receivedDate,
      notes: notes || null,
    }

    setLoading(true)
    const result = isEdit && payment
      ? await updatePayment(payment.id, payload)
      : await createPayment(payload)
    setLoading(false)

    if (result.error) { toast.error(result.error); return }
    toast.success(isEdit ? 'Payment updated' : 'Payment recorded')
    onOpenChange(false)
    if (result.data) onSaved?.(result.data)
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={isEdit ? 'Edit payment' : 'Record payment'} description="Mark a payment as received against an invoice." size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>Invoice *</Label>
          <Select value={invoiceId} onChange={e => setInvoiceId(e.target.value)} disabled={!!defaultInvoiceId || isEdit}>
            <option value="">Select invoice</option>
            {invoices.map(inv => (
              <option key={inv.id} value={inv.id}>
                {inv.invoice_number} — {inv.bill_to_name} ({formatCurrency(inv.total_amount, 'INR')})
              </option>
            ))}
          </Select>
          {selectedInvoice && outstanding && (
            <div className="flex items-center justify-between mt-1.5 text-xs">
              <span className="text-ink-500">Invoice total: {formatCurrency(outstanding.total, 'INR')}</span>
              {outstanding.received > 0 && (
                <span className="text-success-700">Already received: {formatCurrency(outstanding.received, 'INR')}</span>
              )}
            </div>
          )}
          {outstanding && outstanding.outstanding > 0 && (
            <p className="text-xs text-warning-700 font-medium mt-1">
              {formatCurrency(outstanding.outstanding, 'INR')} still outstanding
            </p>
          )}
          {outstanding && outstanding.outstanding === 0 && outstanding.received > 0 && (
            <p className="text-xs text-success-700 font-medium mt-1">This invoice is already fully paid.</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Amount received *</Label>
            <Input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="50000" required />
            {outstanding && outstanding.outstanding > 0 && parseFloat(amount || '0') > 0 && parseFloat(amount) < outstanding.outstanding && (
              <p className="text-xs text-brand-600 mt-1">
                This is a partial payment — {formatCurrency(outstanding.outstanding - parseFloat(amount), 'INR')} will remain outstanding.
              </p>
            )}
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

        <div>
          <Label>Payment method *</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
            {(Object.entries(PAYMENT_METHOD_CONFIG) as [PaymentMethod, { label: string; icon: string }][]).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMethod(key)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                  method === key
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-surface-200 text-ink-500 hover:border-surface-300 hover:text-ink-700'
                }`}
              >
                <span>{cfg.icon}</span>{cfg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Date received</Label>
            <Input type="date" value={receivedDate} onChange={e => setReceivedDate(e.target.value)} />
          </div>
          <div>
            <Label>Transaction ID / UTR (optional)</Label>
            <Input value={transactionId} onChange={e => setTransactionId(e.target.value)} placeholder="e.g. UTR123456" />
          </div>
        </div>

        <div>
          <Label>Notes (optional)</Label>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any reference details..." />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1 justify-center">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1 justify-center">{isEdit ? 'Save changes' : 'Record payment'}</Button>
        </div>
      </form>
    </Modal>
  )
}
