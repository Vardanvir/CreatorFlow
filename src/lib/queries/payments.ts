import { createClient } from '@/lib/supabase'
import type { Payment } from '@/types'

async function getWorkspaceId(): Promise<string | null> {
  const supabase = createClient()
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) return null
  const { data: p } = await supabase.from('profiles').select('active_workspace_id').eq('id', u.user.id).single()
  return p?.active_workspace_id || null
}

export async function fetchPaymentsClient(): Promise<Payment[]> {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return []

  const { data, error } = await supabase
    .from('payments')
    .select('*, invoices(id, invoice_number, total_amount, status), deals(id, brand_name)')
    .eq('workspace_id', workspaceId)
    .order('received_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) { console.error(error); return [] }
  return (data || []) as Payment[]
}

export interface PaymentRevenueSummary {
  total_received: number
  this_month: number
  last_month: number
  by_method: Record<string, number>
  non_inr_count: number
}

export async function fetchPaymentRevenueSummary(): Promise<PaymentRevenueSummary> {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  const empty: PaymentRevenueSummary = { total_received: 0, this_month: 0, last_month: 0, by_method: {}, non_inr_count: 0 }
  if (!workspaceId) return empty

  const { data } = await supabase
    .from('payments')
    .select('amount, currency, received_date, status, method')
    .eq('workspace_id', workspaceId)
    .eq('status', 'received')

  if (!data) return empty

  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  // Same multi-currency correctness fix as the dashboard's fetchDashboardStats:
  // these summary totals are INR-only, with a count of excluded non-INR
  // payments surfaced so nothing is silently dropped without the user knowing.
  const inrPayments = data.filter((p) => p.currency === 'INR')
  const nonInrCount = data.length - inrPayments.length

  return inrPayments.reduce((acc, p) => {
    const amt = Number(p.amount)
    acc.total_received += amt

    if (p.received_date) {
      const d = new Date(p.received_date)
      if (d >= thisMonthStart) acc.this_month += amt
      if (d >= lastMonthStart && d <= lastMonthEnd) acc.last_month += amt
    }

    if (p.method) acc.by_method[p.method] = (acc.by_method[p.method] || 0) + amt
    return acc
  }, { total_received: 0, this_month: 0, last_month: 0, by_method: {} as Record<string, number>, non_inr_count: nonInrCount })
}

export async function fetchInvoicesForPaymentSelect() {
  const supabase = createClient()
  const workspaceId = await getWorkspaceId()
  if (!workspaceId) return []

  const { data } = await supabase
    .from('invoices')
    .select('id, invoice_number, bill_to_name, total_amount, status, deal_id, deals(brand_name)')
    .eq('workspace_id', workspaceId)
    .in('status', ['sent', 'overdue', 'draft', 'partially_paid'])
    .order('created_at', { ascending: false })

  return data || []
}
