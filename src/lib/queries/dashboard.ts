import { createClient } from '@/lib/supabase'
import type { Deal, DashboardStats } from '@/types'

export async function fetchDealsClient(): Promise<Deal[]> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return []

  const { data, error } = await supabase
    .from('deals')
    .select('*, deliverables(id, status, due_date), invoices(id, status, total_amount)')
    .eq('workspace_id', profile.active_workspace_id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error(error)
    return []
  }
  return (data || []) as Deal[]
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const supabase = createClient()
  const empty: DashboardStats = {
    total_deals: 0,
    active_deals: 0,
    total_earnings: 0,
    pending_payments: 0,
    overdue_invoices: 0,
    deliverables_due: 0,
    this_month_earnings: 0,
    last_month_earnings: 0,
    non_inr_payment_count: 0,
    non_inr_invoice_count: 0,
  }

  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return empty

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return empty
  const workspaceId = profile.active_workspace_id

  const [dealsRes, invoicesRes, paymentsRes, deliverablesRes] = await Promise.all([
    supabase.from('deals').select('id, status, deal_value').eq('workspace_id', workspaceId),
    supabase.from('invoices').select('id, status, total_amount, currency, due_date').eq('workspace_id', workspaceId),
    supabase.from('payments').select('amount, currency, received_date, status').eq('workspace_id', workspaceId),
    supabase
      .from('deliverables')
      .select('id, due_date, status')
      .eq('workspace_id', workspaceId)
      .neq('status', 'approved')
      .not('due_date', 'is', null)
      .lte('due_date', new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)),
  ])

  const deals = dealsRes.data || []
  const invoices = invoicesRes.data || []
  const payments = paymentsRes.data || []
  const deliverables = deliverablesRes.data || []

  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  // Multi-currency correctness fix: dashboard totals are INR-only. Summing
  // amounts across different currencies (INR + USD + EUR + GBP) as if they
  // were the same unit would silently produce a meaningless number. Rather
  // than build full exchange-rate conversion for the MVP, we scope the
  // headline totals to INR (the product's default and primary currency) and
  // surface a count of excluded non-INR records so nothing is silently
  // dropped without the user knowing — the dashboard UI uses these counts
  // to show a small "X non-INR invoices/payments not included" note.
  const inrPayments = payments.filter((p) => p.currency === 'INR')
  const nonInrPaymentCount = payments.length - inrPayments.length

  const inrInvoices = invoices.filter((i) => i.currency === 'INR')
  const nonInrInvoiceCount = invoices.length - inrInvoices.length

  const receivedPayments = inrPayments.filter((p) => p.status === 'received')

  const totalEarnings = receivedPayments.reduce((sum, p) => sum + Number(p.amount), 0)

  const thisMonthEarnings = receivedPayments
    .filter((p) => p.received_date && new Date(p.received_date) >= thisMonthStart)
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const lastMonthEarnings = receivedPayments
    .filter((p) => {
      if (!p.received_date) return false
      const d = new Date(p.received_date)
      return d >= lastMonthStart && d <= lastMonthEnd
    })
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const pendingPayments = inrInvoices
    .filter((i) => i.status === 'sent' || i.status === 'overdue' || i.status === 'partially_paid')
    .reduce((sum, i) => sum + Number(i.total_amount), 0)

  return {
    total_deals: deals.length,
    active_deals: deals.filter((d) => !['paid', 'cancelled'].includes(d.status)).length,
    total_earnings: totalEarnings,
    pending_payments: pendingPayments,
    overdue_invoices: invoices.filter((i) => i.status === 'overdue').length,
    deliverables_due: deliverables.length,
    this_month_earnings: thisMonthEarnings,
    last_month_earnings: lastMonthEarnings,
    non_inr_payment_count: nonInrPaymentCount,
    non_inr_invoice_count: nonInrInvoiceCount,
  }
}

export async function fetchEarningsTrend(): Promise<{ month: string; earnings: number }[]> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return []

  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
  sixMonthsAgo.setDate(1)

  const { data: payments } = await supabase
    .from('payments')
    .select('amount, received_date')
    .eq('workspace_id', profile.active_workspace_id)
    .eq('status', 'received')
    .gte('received_date', sixMonthsAgo.toISOString().slice(0, 10))

  const buckets: Record<string, number> = {}
  const labels: string[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    buckets[key] = 0
    labels.push(key)
  }

  for (const p of payments || []) {
    if (!p.received_date) continue
    const d = new Date(p.received_date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (key in buckets) buckets[key] += Number(p.amount)
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return labels.map((key) => {
    const monthIdx = parseInt(key.split('-')[1], 10) - 1
    return { month: monthNames[monthIdx], earnings: buckets[key] }
  })
}

export async function fetchDealsByStatus(): Promise<{ status: string; count: number }[]> {
  const supabase = createClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return []

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) return []

  const { data } = await supabase
    .from('deals')
    .select('status')
    .eq('workspace_id', profile.active_workspace_id)

  const counts: Record<string, number> = {}
  for (const d of data || []) {
    counts[d.status] = (counts[d.status] || 0) + 1
  }
  return Object.entries(counts).map(([status, count]) => ({ status, count }))
}
