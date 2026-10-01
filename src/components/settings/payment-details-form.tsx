'use client'
import { useState, useEffect } from 'react'
import { Wallet, Landmark, Receipt } from 'lucide-react'
import { Input, Label, Select } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { updateWorkspacePaymentDetails } from '@/lib/actions/workspace'
import { useWorkspace } from '@/hooks/use-workspace'
import toast from 'react-hot-toast'

export function PaymentDetailsForm({ canManage }: { canManage: boolean }) {
  const { workspace, refresh } = useWorkspace()
  const [saving, setSaving] = useState(false)

  const [upiId, setUpiId] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [bankIfsc, setBankIfsc] = useState('')
  const [bankName, setBankName] = useState('')
  const [defaultCurrency, setDefaultCurrency] = useState('INR')
  const [invoicePrefix, setInvoicePrefix] = useState('')

  useEffect(() => {
    if (!workspace) return
    setUpiId(workspace.upi_id || '')
    setBankAccountName(workspace.bank_account_name || '')
    setBankAccountNumber(workspace.bank_account_number || '')
    setBankIfsc(workspace.bank_ifsc || '')
    setBankName(workspace.bank_name || '')
    setDefaultCurrency(workspace.default_currency || 'INR')
    setInvoicePrefix(workspace.invoice_prefix || '')
  }, [workspace])

  async function handleSave() {
    if (!invoicePrefix.trim()) {
      toast.error('Invoice prefix is required')
      return
    }
    setSaving(true)
    const result = await updateWorkspacePaymentDetails({
      upi_id: upiId || null,
      bank_account_name: bankAccountName || null,
      bank_account_number: bankAccountNumber || null,
      bank_ifsc: bankIfsc || null,
      bank_name: bankName || null,
      default_currency: defaultCurrency,
      invoice_prefix: invoicePrefix,
    })
    setSaving(false)

    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Payment details updated')
    refresh()
  }

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <Wallet className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">UPI</h3>
        </div>
        <div className="p-5">
          <Label>UPI ID</Label>
          <Input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            disabled={!canManage}
            placeholder="riyacreates@upi"
          />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <Landmark className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">Bank account</h3>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <Label>Account holder name</Label>
            <Input value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} disabled={!canManage} placeholder="Riya Sharma" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Account number</Label>
              <Input value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} disabled={!canManage} placeholder="000123456789" />
            </div>
            <div>
              <Label>IFSC code</Label>
              <Input
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                disabled={!canManage}
                placeholder="HDFC0000123"
                maxLength={11}
              />
            </div>
          </div>
          <div>
            <Label>Bank name</Label>
            <Input value={bankName} onChange={(e) => setBankName(e.target.value)} disabled={!canManage} placeholder="HDFC Bank" />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <Receipt className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">Invoicing defaults</h3>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Default currency</Label>
              <Select value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)} disabled={!canManage}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </Select>
            </div>
            <div>
              <Label>Invoice prefix</Label>
              <Input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())} disabled={!canManage} placeholder="INV" maxLength={10} />
            </div>
          </div>
          <p className="text-xs text-ink-300">
            Next invoice number: {invoicePrefix || workspace?.invoice_prefix || 'INV'}-{(workspace?.invoice_number_seq ?? 0) + 1}. Changing the prefix only affects invoices created from now on — past invoice numbers are never changed.
          </p>
        </div>
      </div>

      {canManage ? (
        <div className="flex justify-end">
          <Button onClick={handleSave} loading={saving}>Save changes</Button>
        </div>
      ) : (
        <p className="text-xs text-ink-300 text-center">
          Only workspace owners and admins can edit payment details.
        </p>
      )}
    </div>
  )
}
