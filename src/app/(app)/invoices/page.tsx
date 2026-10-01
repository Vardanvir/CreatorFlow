'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Plus, Search, X, Printer, Info, Download } from 'lucide-react'
import { InvoiceRow } from '@/components/invoices/invoice-row'
import { InvoiceFormModal } from '@/components/invoices/invoice-form-modal'
import { InvoicePrintView } from '@/components/invoices/invoice-print-view'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { fetchInvoicesClient, fetchInvoiceRevenueSummary, type InvoiceRevenueSummary } from '@/lib/queries/invoices'
import { fetchDealsForSelect } from '@/lib/queries/deliverables'
import { deleteInvoice } from '@/lib/actions/invoices'
import { formatCurrency, INVOICE_STATUS_CONFIG, toCSV, downloadCSV } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Invoice, InvoiceStatus } from '@/types'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [deals, setDeals] = useState<any[]>([])
  const [summary, setSummary] = useState<InvoiceRevenueSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all')

  const [formOpen, setFormOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null)
  const [printingInvoice, setPrintingInvoice] = useState<Invoice | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    const [invData, dealsData, summaryData] = await Promise.all([
      fetchInvoicesClient(),
      fetchDealsForSelect(),
      fetchInvoiceRevenueSummary(),
    ])
    setInvoices(invData)
    setDeals(dealsData)
    setSummary(summaryData)
    setLoading(false)
  }

  const filtered = useMemo(() => invoices.filter(inv => {
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return inv.invoice_number.toLowerCase().includes(q) ||
        inv.bill_to_name.toLowerCase().includes(q) ||
        (inv as any).deal?.brand_name?.toLowerCase().includes(q)
    }
    return true
  }), [invoices, search, statusFilter])

  function handleExportCSV() {
    if (filtered.length === 0) return
    const csv = toCSV(filtered, [
      { key: 'invoice_number', label: 'Invoice Number' },
      { key: 'issued_date', label: 'Issued Date' },
      { key: 'due_date', label: 'Due Date' },
      { key: 'status', label: 'Status' },
      { key: 'bill_to_name', label: 'Bill To' },
      { key: 'bill_to_gst_number', label: 'Bill To GST' },
      { key: 'subtotal', label: 'Subtotal' },
      { key: 'gst_rate', label: 'GST Rate (%)' },
      { key: 'cgst_amount', label: 'CGST' },
      { key: 'sgst_amount', label: 'SGST' },
      { key: 'igst_amount', label: 'IGST' },
      { key: 'total_amount', label: 'Total Amount' },
      { key: 'currency', label: 'Currency' },
      { key: 'paid_date', label: 'Paid Date' },
    ])
    downloadCSV(`creatorflow-invoices-${new Date().toISOString().slice(0, 10)}.csv`, csv)
    toast.success(`Exported ${filtered.length} invoice${filtered.length > 1 ? 's' : ''}`)
  }

  function handleSaved(inv: Invoice) {
    setInvoices(prev => {
      const exists = prev.some(i => i.id === inv.id)
      return exists ? prev.map(i => i.id === inv.id ? inv : i) : [inv, ...prev]
    })
    fetchInvoiceRevenueSummary().then(setSummary)
  }

  function handleStatusChange(id: string, status: InvoiceStatus) {
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, status } : i))
    fetchInvoiceRevenueSummary().then(setSummary)
  }

  async function handleDelete() {
    if (!deletingInvoice) return
    const result = await deleteInvoice(deletingInvoice.id, deletingInvoice.deal_id)
    if (result.error) { toast.error(result.error); return }
    toast.success('Invoice deleted')
    setInvoices(prev => prev.filter(i => i.id !== deletingInvoice.id))
    setSummary(await fetchInvoiceRevenueSummary())
    setDeletingInvoice(null)
  }

  function handlePrint(invoice: Invoice) {
    setPrintingInvoice(invoice)
    setTimeout(() => {
      window.print()
    }, 300)
  }

  return (
    <>
      {/* Hidden print layer */}
      {printingInvoice && (
        <div className="hidden print:block fixed inset-0 bg-white z-[9999]">
          <InvoicePrintView invoice={printingInvoice as any} />
        </div>
      )}

      <Topbar
        title="Invoices"
        actions={<Button onClick={() => { setEditingInvoice(null); setFormOpen(true) }}><Plus className="w-4 h-4" /> New invoice</Button>}
      />

      <div className="p-4 md:p-6 max-w-5xl">
        {/* Revenue summary cards */}
        {summary && summary.non_inr_count > 0 && (
          <div className="flex items-start gap-2.5 mb-4 px-4 py-3 rounded-xl bg-warning-50 border border-warning-100">
            <Info className="w-4 h-4 text-warning-700 shrink-0 mt-0.5" />
            <p className="text-sm text-warning-700">
              Totals below are in ₹ INR only. {summary.non_inr_count} invoice{summary.non_inr_count > 1 ? 's' : ''} in other currencies {summary.non_inr_count > 1 ? "aren't" : "isn't"} included.
            </p>
          </div>
        )}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Total invoiced', value: formatCurrency(summary.total_invoiced, 'INR'), accent: 'text-ink-900' },
              { label: 'Paid', value: formatCurrency(summary.total_paid, 'INR'), accent: 'text-success-700' },
              { label: 'Outstanding', value: formatCurrency(summary.total_outstanding, 'INR'), accent: 'text-warning-700' },
              { label: 'Overdue', value: formatCurrency(summary.total_overdue, 'INR'), accent: 'text-danger-700' },
            ].map(card => (
              <div key={card.label} className="card p-4">
                <div className="text-xs text-ink-500 uppercase tracking-wide mb-1.5">{card.label}</div>
                <div className={`text-xl font-semibold ${card.accent}`}>{card.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice # or brand..." className="pl-9" />
            {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-ink-300" /></button>}
          </div>
          <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value as InvoiceStatus | 'all')} className="sm:w-44">
            <option value="all">All statuses</option>
            {(['draft', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled'] as InvoiceStatus[]).map(s => (
              <option key={s} value={s}>{INVOICE_STATUS_CONFIG[s].label}</option>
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
            <p className="text-sm text-ink-500">No invoices yet.{invoices.length === 0 ? ' Create your first invoice above.' : ' Try adjusting filters.'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(inv => (
              <InvoiceRow
                key={inv.id}
                invoice={inv as any}
                onEdit={() => { setEditingInvoice(inv); setFormOpen(true) }}
                onDelete={() => setDeletingInvoice(inv)}
                onStatusChange={handleStatusChange}
                onPrint={() => handlePrint(inv)}
              />
            ))}
          </div>
        )}
      </div>

      <InvoiceFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        invoice={editingInvoice}
        deals={deals}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={!!deletingInvoice}
        onOpenChange={o => !o && setDeletingInvoice(null)}
        title="Delete this invoice?"
        description={`Invoice ${deletingInvoice?.invoice_number} will be permanently deleted. Any recorded payments against it will also be removed.`}
        confirmLabel="Delete invoice"
        onConfirm={handleDelete}
      />
    </>
  )
}
