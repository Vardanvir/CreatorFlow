import { createClient } from '@/lib/supabase'
import type { Invoice } from '@/types'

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

export async function fetchInvoicesClient(): Promise<Invoice[]> {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return []

  const { data, error } = await supabase
    .from('invoices')
    .select('*, deals(id, brand_name, campaign_name, status), payments(*)')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error) { console.error(error); return [] }
  return (data || []) as Invoice[]
}

export async function fetchInvoiceOutstandingBalance(invoiceId: string): Promise<{ total: number; received: number; outstanding: number }> {
  const supabase = createClient()

  const { data: invoice } = await supabase.from('invoices').select('total_amount').eq('id', invoiceId).single()
  const { data: payments } = await supabase.from('payments').select('amount').eq('invoice_id', invoiceId).eq('status', 'received')

  const total = Number(invoice?.total_amount || 0)
  const received = (payments || []).reduce((s, p) => s + Number(p.amount), 0)
  return { total, received, outstanding: Math.max(total - received, 0) }
}

export async function fetchInvoiceById(id: string): Promise<Invoice | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('invoices')
    .select('*, deals(*), payments(*)')
    .eq('id', id)
    .single()
  if (error) { console.error(error); return null }
  return data as Invoice
}

export interface InvoiceRevenueSummary {
  total_invoiced: number
  total_paid: number
  total_outstanding: number // sent + partially_paid + overdue, minus whatever's already been received
  total_overdue: number
  count_draft: number
  count_sent: number
  count_partially_paid: number
  count_paid: number
  count_overdue: number
  non_inr_count: number
}

export async function fetchInvoiceRevenueSummary(): Promise<InvoiceRevenueSummary> {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  const empty: InvoiceRevenueSummary = {
    total_invoiced: 0, total_paid: 0, total_outstanding: 0, total_overdue: 0,
    count_draft: 0, count_sent: 0, count_partially_paid: 0, count_paid: 0, count_overdue: 0,
    non_inr_count: 0,
  }
  if (!workspaceId) return empty

  const { data: allInvoices } = await supabase
    .from('invoices')
    .select('id, status, total_amount, currency')
    .eq('workspace_id', workspaceId)
    .neq('status', 'cancelled')

  if (!allInvoices || allInvoices.length === 0) return empty

  // Same multi-currency correctness fix as the dashboard and payments
  // summaries: revenue totals are INR-only, with a count of excluded
  // non-INR invoices surfaced so nothing is silently dropped.
  const invoices = allInvoices.filter((i) => i.currency === 'INR')
  const nonInrCount = allInvoices.length - invoices.length

  if (invoices.length === 0) return { ...empty, non_inr_count: nonInrCount }

  // Outstanding balance needs actual received amounts per invoice, not just
  // status, since a partially_paid invoice is only outstanding for the
  // unpaid remainder — not its full total.
  const { data: payments } = await supabase
    .from('payments')
    .select('invoice_id, amount')
    .eq('workspace_id', workspaceId)
    .eq('status', 'received')

  const receivedByInvoice = new Map<string, number>()
  for (const p of payments || []) {
    receivedByInvoice.set(p.invoice_id, (receivedByInvoice.get(p.invoice_id) || 0) + Number(p.amount))
  }

  return invoices.reduce((acc, inv) => {
    const total = Number(inv.total_amount)
    const received = receivedByInvoice.get(inv.id) || 0
    const outstanding = Math.max(total - received, 0)

    acc.total_invoiced += total

    if (inv.status === 'paid') { acc.total_paid += received; acc.count_paid++ }
    else if (inv.status === 'partially_paid') { acc.total_paid += received; acc.total_outstanding += outstanding; acc.count_partially_paid++ }
    else if (inv.status === 'overdue') { acc.total_outstanding += outstanding; acc.total_overdue += outstanding; acc.count_overdue++ }
    else if (inv.status === 'sent') { acc.total_outstanding += outstanding; acc.count_sent++ }
    else if (inv.status === 'draft') { acc.count_draft++ }

    return acc
  }, { ...empty, non_inr_count: nonInrCount })
}
