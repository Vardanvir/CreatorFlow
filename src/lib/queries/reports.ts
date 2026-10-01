import { createClient } from '@/lib/supabase'

async function getWorkspaceId(): Promise<string | null> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return null
  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()
  return profile?.active_workspace_id || null
}

export interface FinancialYearSummary {
  total_invoiced: number
  total_received: number
  total_outstanding: number
  gst_collected: number
  non_inr_invoice_count: number
  non_inr_payment_count: number
}

/**
 * Summary cards for the Reports page, scoped to one financial year
 * (start/end are plain 'YYYY-MM-DD' strings from getFinancialYearRange()).
 * INR-only, with the same exclusion-count pattern as fetchDashboardStats()
 * and fetchInvoiceRevenueSummary() — this is a headline aggregate, so it
 * follows the same Phase 7.5 multi-currency correctness rule those do.
 * Full-currency CSV export of the underlying records is a separate
 * function (fetchFinancialYearInvoices/fetchFinancialYearPayments) with
 * deliberately different behavior — a data dump, not a headline number.
 */
export async function fetchFinancialYearSummary(start: string, end: string): Promise<FinancialYearSummary> {
  const supabase = createClient()
  const empty: FinancialYearSummary = {
    total_invoiced: 0, total_received: 0, total_outstanding: 0, gst_collected: 0,
    non_inr_invoice_count: 0, non_inr_payment_count: 0,
  }
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return empty

  const [invoicesRes, paymentsInFYRes] = await Promise.all([
    supabase
      .from('invoices')
      .select('id, status, total_amount, currency, tax_amount, issued_date')
      .eq('workspace_id', workspaceId)
      .neq('status', 'cancelled')
      .gte('issued_date', start)
      .lte('issued_date', end),
    supabase
      .from('payments')
      .select('amount, currency, received_date, status')
      .eq('workspace_id', workspaceId)
      .eq('status', 'received')
      .gte('received_date', start)
      .lte('received_date', end),
  ])

  const allInvoices = invoicesRes.data || []
  const allPaymentsInFY = paymentsInFYRes.data || []

  const inrInvoices = allInvoices.filter((i) => i.currency === 'INR')
  const nonInrInvoiceCount = allInvoices.length - inrInvoices.length

  const inrPaymentsInFY = allPaymentsInFY.filter((p) => p.currency === 'INR')
  const nonInrPaymentCount = allPaymentsInFY.length - inrPaymentsInFY.length

  const totalInvoiced = inrInvoices.reduce((sum, i) => sum + Number(i.total_amount), 0)
  const gstCollected = inrInvoices.reduce((sum, i) => sum + Number(i.tax_amount), 0)
  // "Received" for the headline card means cash that actually landed during
  // this FY (cash-flow view) — this can legitimately include payments
  // against invoices issued in an earlier FY, which is correct behavior,
  // not a bug.
  const totalReceived = inrPaymentsInFY.reduce((sum, p) => sum + Number(p.amount), 0)

  // "Outstanding" means something different: how much of what was invoiced
  // *in this FY* remains unpaid, regardless of when (or whether) it's later
  // paid. That requires the actual payments against these specific invoice
  // IDs, not just payments that happened to be received inside this FY's
  // date window — same per-invoice matching already used by
  // fetchInvoiceRevenueSummary() in lib/queries/invoices.ts, reused here
  // rather than reinvented with different (and subtly wrong) semantics.
  const invoiceIds = inrInvoices.map((i) => i.id)
  let totalOutstanding = 0
  if (invoiceIds.length > 0) {
    const { data: paymentsAgainstTheseInvoices } = await supabase
      .from('payments')
      .select('invoice_id, amount')
      .eq('workspace_id', workspaceId)
      .eq('status', 'received')
      .in('invoice_id', invoiceIds)

    const receivedByInvoice = new Map<string, number>()
    for (const p of paymentsAgainstTheseInvoices || []) {
      receivedByInvoice.set(p.invoice_id, (receivedByInvoice.get(p.invoice_id) || 0) + Number(p.amount))
    }
    totalOutstanding = inrInvoices.reduce((sum, inv) => {
      const received = receivedByInvoice.get(inv.id) || 0
      return sum + Math.max(Number(inv.total_amount) - received, 0)
    }, 0)
  }

  return {
    total_invoiced: totalInvoiced,
    total_received: totalReceived,
    total_outstanding: totalOutstanding,
    gst_collected: gstCollected,
    non_inr_invoice_count: nonInrInvoiceCount,
    non_inr_payment_count: nonInrPaymentCount,
  }
}

/**
 * Full invoice records for CSV export, scoped to one financial year.
 * Deliberately includes every currency (unlike the summary cards above) —
 * this is a record dump for GST filing / a CA, not a headline aggregate,
 * so nothing should be silently excluded here.
 */
export async function fetchFinancialYearInvoices(start: string, end: string) {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return []

  const { data, error } = await supabase
    .from('invoices')
    .select('invoice_number, issued_date, due_date, status, bill_to_name, bill_to_gst_number, subtotal, gst_rate, cgst_amount, sgst_amount, igst_amount, total_amount, currency, paid_date')
    .eq('workspace_id', workspaceId)
    .gte('issued_date', start)
    .lte('issued_date', end)
    .order('issued_date', { ascending: true })

  if (error) { console.error(error); return [] }
  return data || []
}

/**
 * Full payment records for CSV export, scoped to one financial year.
 * Same all-currency-included reasoning as fetchFinancialYearInvoices().
 */
export async function fetchFinancialYearPayments(start: string, end: string) {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return []

  const { data, error } = await supabase
    .from('payments')
    .select('received_date, amount, currency, method, status, transaction_id, notes, invoices(invoice_number)')
    .eq('workspace_id', workspaceId)
    .gte('received_date', start)
    .lte('received_date', end)
    .order('received_date', { ascending: true })

  if (error) { console.error(error); return [] }
  return data || []
}

/**
 * 12-month (April → March) earnings breakdown for the FY chart — same
 * "received payments, INR-only" basis as the dashboard's earnings trend
 * (fetchEarningsTrend in queries/dashboard.ts), just bucketed by the FY's
 * own 12 months instead of a rolling 6.
 */
export async function fetchFinancialYearMonthlyEarnings(fy: string): Promise<{ month: string; earnings: number }[]> {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  const monthNames = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']
  const empty = monthNames.map((month) => ({ month, earnings: 0 }))
  if (!workspaceId) return empty

  const startYear = parseInt(fy.split('-')[0], 10)
  const { data: payments } = await supabase
    .from('payments')
    .select('amount, currency, received_date, status')
    .eq('workspace_id', workspaceId)
    .eq('status', 'received')
    .eq('currency', 'INR')
    .gte('received_date', `${startYear}-04-01`)
    .lte('received_date', `${startYear + 1}-03-31`)

  const buckets = new Array(12).fill(0)
  for (const p of payments || []) {
    if (!p.received_date) continue
    const d = new Date(p.received_date)
    const calendarMonth = d.getMonth() // 0 = Jan
    // April (calendar month 3) is FY-bucket 0, ..., March (calendar month 2) is FY-bucket 11
    const fyBucket = calendarMonth >= 3 ? calendarMonth - 3 : calendarMonth + 9
    buckets[fyBucket] += Number(p.amount)
  }

  return monthNames.map((month, i) => ({ month, earnings: buckets[i] }))
}
