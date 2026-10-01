'use client'
import { useState, useEffect, useMemo } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, X, MoreVertical, Info, Download } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { PaymentFormModal } from '@/components/payments/payment-form-modal'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  fetchPaymentsClient, fetchPaymentRevenueSummary, fetchInvoicesForPaymentSelect,
  type PaymentRevenueSummary,
} from '@/lib/queries/payments'
import { deletePayment } from '@/lib/actions/payments'
import { formatCurrency, formatDate, PAYMENT_METHOD_CONFIG, PAYMENT_STATUS_CONFIG, toCSV, downloadCSV } from '@/lib/utils'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { Payment } from '@/types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [summary, setSummary] = useState<PaymentRevenueSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)
  const [deletingPayment, setDeletingPayment] = useState<Payment | null>(null)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    const [pData, invData, sumData] = await Promise.all([
      fetchPaymentsClient(),
      fetchInvoicesForPaymentSelect(),
      fetchPaymentRevenueSummary(),
    ])
    setPayments(pData)
    setInvoices(invData)
    setSummary(sumData)
    setLoading(false)
  }

  const filtered = useMemo(() => payments.filter(p => {
    if (methodFilter && p.method !== methodFilter) return false
    if (search) {
      const q = search.toLowerCase()
      const inv = (p as any).invoices
      return (
        (inv?.invoice_number || '').toLowerCase().includes(q) ||
        (p.transaction_id || '').toLowerCase().includes(q) ||
        ((p as any).deals?.brand_name || '').toLowerCase().includes(q)
      )
    }
    return true
  }), [payments, search, methodFilter])

  function handleExportCSV() {
    if (filtered.length === 0) return
    const csv = toCSV(filtered, [
      { key: 'received_date', label: 'Received Date' },
      { key: 'invoice_number', label: 'Invoice Number', format: (p: any) => p.invoices?.invoice_number || '' },
      { key: 'amount', label: 'Amount' },
      { key: 'currency', label: 'Currency' },
      { key: 'method', label: 'Method' },
      { key: 'status', label: 'Status' },
      { key: 'transaction_id', label: 'Transaction ID' },
      { key: 'notes', label: 'Notes' },
    ])
    downloadCSV(`creatorflow-payments-${new Date().toISOString().slice(0, 10)}.csv`, csv)
    toast.success(`Exported ${filtered.length} payment${filtered.length > 1 ? 's' : ''}`)
  }

  function handleSaved(p: Payment) {
    setPayments(prev => {
      const exists = prev.some(x => x.id === p.id)
      return exists ? prev.map(x => x.id === p.id ? p : x) : [p, ...prev]
    })
    fetchPaymentRevenueSummary().then(setSummary)
  }

  async function handleDelete() {
    if (!deletingPayment) return
    const result = await deletePayment(deletingPayment.id)
    if (result.error) { toast.error(result.error); return }
    toast.success('Payment deleted')
    setPayments(prev => prev.filter(p => p.id !== deletingPayment.id))
    setSummary(await fetchPaymentRevenueSummary())
    setDeletingPayment(null)
  }

  const momChange = summary && summary.last_month > 0
    ? ((summary.this_month - summary.last_month) / summary.last_month * 100).toFixed(0)
    : null

  return (
    <>
      <Topbar title="Payments" actions={
        <Button onClick={() => { setEditingPayment(null); setFormOpen(true) }}>
          <Plus className="w-4 h-4" /> Record payment
        </Button>
      } />

      <div className="p-4 md:p-6 max-w-5xl">
        {summary && summary.non_inr_count > 0 && (
          <div className="flex items-start gap-2.5 mb-4 px-4 py-3 rounded-xl bg-warning-50 border border-warning-100">
            <Info className="w-4 h-4 text-warning-700 shrink-0 mt-0.5" />
            <p className="text-sm text-warning-700">
              Totals below are in ₹ INR only. {summary.non_inr_count} payment{summary.non_inr_count > 1 ? 's' : ''} in other currencies {summary.non_inr_count > 1 ? "aren't" : "isn't"} included.
            </p>
          </div>
        )}
        {/* Revenue summary */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            <div className="card p-4">
              <div className="text-xs text-ink-500 uppercase tracking-wide mb-1.5">Total received</div>
              <div className="text-xl font-semibold text-success-700">{formatCurrency(summary.total_received, 'INR')}</div>
            </div>
            <div className="card p-4">
              <div className="text-xs text-ink-500 uppercase tracking-wide mb-1.5">This month</div>
              <div className="text-xl font-semibold text-ink-900">{formatCurrency(summary.this_month, 'INR')}</div>
              {momChange !== null && (
                <div className={`text-xs font-medium mt-1 ${Number(momChange) >= 0 ? 'text-success-700' : 'text-danger-500'}`}>
                  {Number(momChange) >= 0 ? '↑' : '↓'} {Math.abs(Number(momChange))}% vs last month
                </div>
              )}
            </div>
            <div className="card p-4 col-span-2 lg:col-span-1">
              <div className="text-xs text-ink-500 uppercase tracking-wide mb-2">By method</div>
              <div className="space-y-1">
                {Object.entries(summary.by_method).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([method, amt]) => {
                  const cfg = PAYMENT_METHOD_CONFIG[method as keyof typeof PAYMENT_METHOD_CONFIG]
                  return (
                    <div key={method} className="flex items-center justify-between text-xs">
                      <span className="text-ink-500">{cfg?.icon} {cfg?.label || method}</span>
                      <span className="font-medium text-ink-900">{formatCurrency(amt, 'INR')}</span>
                    </div>
                  )
                })}
                {Object.keys(summary.by_method).length === 0 && <span className="text-xs text-ink-300">No payments yet</span>}
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice # or brand..." className="pl-9" />
            {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-ink-300" /></button>}
          </div>
          <Select value={methodFilter} onChange={e => setMethodFilter(e.target.value)} className="sm:w-44">
            <option value="">All methods</option>
            {Object.entries(PAYMENT_METHOD_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.icon} {v.label}</option>
            ))}
          </Select>
          <Button variant="secondary" onClick={handleExportCSV} disabled={filtered.length === 0}>
            <Download className="w-4 h-4" /> Export CSV
          </Button>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-dashed border-surface-200 rounded-2xl py-16 text-center">
            <p className="text-sm text-ink-500">{payments.length === 0 ? 'No payments recorded yet.' : 'No payments match your filters.'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(p => {
              const inv = (p as any).invoices
              const deal = (p as any).deals
              const methodCfg = PAYMENT_METHOD_CONFIG[p.method as keyof typeof PAYMENT_METHOD_CONFIG]
              const statusCfg = PAYMENT_STATUS_CONFIG[p.status as keyof typeof PAYMENT_STATUS_CONFIG]

              return (
                <div key={p.id} className="flex items-center gap-3 p-4 bg-surface-0 border border-surface-200 rounded-xl hover:border-surface-300 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-success-50 flex items-center justify-center shrink-0 text-base">
                    {methodCfg?.icon || '💰'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {inv && <span className="text-sm font-semibold text-ink-900 font-mono">{inv.invoice_number}</span>}
                      {deal && <Link href={`/deals/${p.deal_id}`} className="text-xs text-brand-500 hover:text-brand-600">{deal.brand_name}</Link>}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-ink-300">
                      <span>{methodCfg?.label || p.method}</span>
                      {p.transaction_id && <span>· {p.transaction_id}</span>}
                      {p.received_date && <span>· {formatDate(p.received_date)}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-success-700">{formatCurrency(p.amount, p.currency)}</div>
                    <Badge className={cn(statusCfg?.color, 'mt-0.5')}>{statusCfg?.label}</Badge>
                  </div>
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <button className="p-1.5 rounded-md hover:bg-surface-100 shrink-0"><MoreVertical className="w-4 h-4 text-ink-300" /></button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
                        <DropdownMenu.Item onSelect={() => { setEditingPayment(p); setFormOpen(true) }} className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none">Edit</DropdownMenu.Item>
                        <DropdownMenu.Item onSelect={() => setDeletingPayment(p)} className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none">Delete</DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <PaymentFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        payment={editingPayment}
        invoices={invoices}
        onSaved={handleSaved}
      />
      <ConfirmDialog
        open={!!deletingPayment}
        onOpenChange={o => !o && setDeletingPayment(null)}
        title="Delete this payment?"
        description="This payment record will be permanently deleted. The linked invoice status may revert to unpaid."
        confirmLabel="Delete payment"
        onConfirm={handleDelete}
      />
    </>
  )
}
