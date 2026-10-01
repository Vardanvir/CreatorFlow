'use client'
import { useState, useEffect } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Select } from '@/components/ui/input'
import { Info, Receipt, Wallet, AlertCircle, FileText, Download } from 'lucide-react'
import { StatCard } from '@/components/dashboard/stat-card'
import { FYEarningsChart } from '@/components/reports/fy-earnings-chart'
import { Button } from '@/components/ui/button'
import {
  fetchFinancialYearSummary, fetchFinancialYearMonthlyEarnings,
  fetchFinancialYearInvoices, fetchFinancialYearPayments,
  type FinancialYearSummary,
} from '@/lib/queries/reports'
import { formatCurrency, getCurrentFinancialYear, getAvailableFinancialYears, getFinancialYearRange, toCSV, downloadCSV } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function ReportsPage() {
  const [fy, setFy] = useState(getCurrentFinancialYear())
  const [summary, setSummary] = useState<FinancialYearSummary | null>(null)
  const [monthlyEarnings, setMonthlyEarnings] = useState<{ month: string; earnings: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState<'invoices' | 'payments' | null>(null)

  const availableYears = getAvailableFinancialYears()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const { start, end } = getFinancialYearRange(fy)
    Promise.all([
      fetchFinancialYearSummary(start, end),
      fetchFinancialYearMonthlyEarnings(fy),
    ]).then(([summaryData, earningsData]) => {
      // Guard against a stale response overwriting a newer one if the FY
      // selector changes again before this fetch resolves.
      if (!cancelled) {
        setSummary(summaryData)
        setMonthlyEarnings(earningsData)
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [fy])

  async function handleExportInvoices() {
    setExporting('invoices')
    const { start, end } = getFinancialYearRange(fy)
    const rows = await fetchFinancialYearInvoices(start, end)
    setExporting(null)
    if (rows.length === 0) {
      toast.error(`No invoices to export for FY ${fy}`)
      return
    }
    const csv = toCSV(rows, [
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
    downloadCSV(`creatorflow-invoices-FY${fy}.csv`, csv)
    toast.success(`Exported ${rows.length} invoice${rows.length > 1 ? 's' : ''} for FY ${fy}`)
  }

  async function handleExportPayments() {
    setExporting('payments')
    const { start, end } = getFinancialYearRange(fy)
    const rows = await fetchFinancialYearPayments(start, end)
    setExporting(null)
    if (rows.length === 0) {
      toast.error(`No payments to export for FY ${fy}`)
      return
    }
    const csv = toCSV(rows, [
      { key: 'received_date', label: 'Received Date' },
      { key: 'invoice_number', label: 'Invoice Number', format: (p: any) => p.invoices?.invoice_number || '' },
      { key: 'amount', label: 'Amount' },
      { key: 'currency', label: 'Currency' },
      { key: 'method', label: 'Method' },
      { key: 'status', label: 'Status' },
      { key: 'transaction_id', label: 'Transaction ID' },
      { key: 'notes', label: 'Notes' },
    ])
    downloadCSV(`creatorflow-payments-FY${fy}.csv`, csv)
    toast.success(`Exported ${rows.length} payment${rows.length > 1 ? 's' : ''} for FY ${fy}`)
  }

  const nonInrTotal = (summary?.non_inr_invoice_count || 0) + (summary?.non_inr_payment_count || 0)

  return (
    <div>
      <Topbar
        title="Reports"
        actions={
          <Select value={fy} onChange={(e) => setFy(e.target.value)} className="w-36">
            {availableYears.map((y) => (
              <option key={y} value={y}>FY {y}</option>
            ))}
          </Select>
        }
      />

      <div className="p-4 md:p-6 max-w-5xl">
        {summary && nonInrTotal > 0 && (
          <div className="flex items-start gap-2.5 mb-4 px-4 py-3 rounded-xl bg-warning-50 border border-warning-100">
            <Info className="w-4 h-4 text-warning-700 shrink-0 mt-0.5" />
            <p className="text-sm text-warning-700">
              Summary cards below are in ₹ INR only. {nonInrTotal} record{nonInrTotal > 1 ? 's' : ''} in other currencies {nonInrTotal > 1 ? "aren't" : "isn't"} included — use the CSV exports below for every currency.
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : summary ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard label="Total invoiced" value={formatCurrency(summary.total_invoiced, 'INR')} icon={FileText} accent="brand" />
            <StatCard label="Received" value={formatCurrency(summary.total_received, 'INR')} icon={Wallet} accent="success" />
            <StatCard label="Outstanding" value={formatCurrency(summary.total_outstanding, 'INR')} icon={AlertCircle} accent="warning" />
            <StatCard label="GST collected" value={formatCurrency(summary.gst_collected, 'INR')} icon={Receipt} accent="brand" />
          </div>
        ) : null}

        {!loading && summary && summary.total_invoiced === 0 && summary.total_received === 0 && (
          <div className="border border-dashed border-surface-200 rounded-2xl py-16 text-center">
            <p className="text-sm text-ink-500">No invoices or payments recorded for FY {fy} yet.</p>
          </div>
        )}

        {!loading && summary && (summary.total_invoiced > 0 || summary.total_received > 0) && (
          <>
            <div className="mb-6">
              <FYEarningsChart data={monthlyEarnings} fy={fy} />
            </div>

            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink-900 mb-1">Export for FY {fy}</h3>
              <p className="text-xs text-ink-300 mb-4">
                Includes every currency, with full GST columns on the invoice export — for GST filing, ITR prep, or sharing with your CA.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="secondary" onClick={handleExportInvoices} loading={exporting === 'invoices'}>
                  <Download className="w-4 h-4" /> Export Invoices (CSV)
                </Button>
                <Button variant="secondary" onClick={handleExportPayments} loading={exporting === 'payments'}>
                  <Download className="w-4 h-4" /> Export Payments (CSV)
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
