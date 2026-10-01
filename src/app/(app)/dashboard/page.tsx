'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Topbar } from '@/components/layout/topbar'
import { StatCard } from '@/components/dashboard/stat-card'
import { EarningsChart } from '@/components/dashboard/earnings-chart'
import { PipelineChart } from '@/components/dashboard/pipeline-chart'
import { DeadlinesWidget } from '@/components/dashboard/deadlines-widget'
import { Button } from '@/components/ui/button'
import { DealFormModal } from '@/components/deals/deal-form-modal'
import {
  fetchDashboardStats, fetchEarningsTrend, fetchDealsByStatus,
} from '@/lib/queries/dashboard'
import { fetchUsageRightsExpiringSoonCount } from '@/lib/queries/usage-rights'
import { createClient } from '@/lib/supabase'
import { formatINR } from '@/lib/utils'
import { Briefcase, Wallet, AlertTriangle, ListChecks, Plus, ShieldCheck, Info } from 'lucide-react'
import { useWorkspace } from '@/hooks/use-workspace'
import type { DashboardStats } from '@/types'

export default function DashboardPage() {
  const { profile, workspace } = useWorkspace()
  const supabase = createClient()

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trend, setTrend] = useState<{ month: string; earnings: number }[]>([])
  const [pipeline, setPipeline] = useState<{ status: string; count: number }[]>([])
  const [deadlines, setDeadlines] = useState<any[]>([])
  const [expiringSoonCount, setExpiringSoonCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    const [statsData, trendData, pipelineData, deadlinesData, expiringSoonData] = await Promise.all([
      fetchDashboardStats(),
      fetchEarningsTrend(),
      fetchDealsByStatus(),
      loadDeadlines(),
      fetchUsageRightsExpiringSoonCount(),
    ])
    setStats(statsData)
    setTrend(trendData)
    setPipeline(pipelineData)
    setDeadlines(deadlinesData)
    setExpiringSoonCount(expiringSoonData)
    setLoading(false)
  }

  async function loadDeadlines() {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return []
    const { data: profileData } = await supabase
      .from('profiles')
      .select('active_workspace_id')
      .eq('id', userData.user.id)
      .single()
    if (!profileData?.active_workspace_id) return []

    const weekFromNow = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    const { data } = await supabase
      .from('deliverables')
      .select('id, title, due_date, deal_id, deals(brand_name)')
      .eq('workspace_id', profileData.active_workspace_id)
      .neq('status', 'approved')
      .not('due_date', 'is', null)
      .lte('due_date', weekFromNow)
      .order('due_date', { ascending: true })

    return (data || []).map((d: any) => ({
      id: d.id,
      title: d.title,
      due_date: d.due_date,
      deal_id: d.deal_id,
      brand_name: d.deals?.brand_name,
    }))
  }

  const firstName = profile?.full_name?.split(' ')[0] || 'there'
  const momChange = stats && stats.last_month_earnings > 0
    ? ((stats.this_month_earnings - stats.last_month_earnings) / stats.last_month_earnings) * 100
    : null

  return (
    <>
      <Topbar
        title="Dashboard"
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4" /> New deal
          </Button>
        }
      />

      <div className="p-4 md:p-6 max-w-7xl">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-ink-900">Hey {firstName} 👋</h2>
          <p className="text-sm text-ink-500 mt-0.5">Here's how things are looking across your brand deals.</p>
        </div>

        {!loading && stats && (stats.non_inr_payment_count > 0 || stats.non_inr_invoice_count > 0) && (
          <div className="flex items-start gap-2.5 mb-6 px-4 py-3 rounded-xl bg-warning-50 border border-warning-100">
            <Info className="w-4 h-4 text-warning-700 shrink-0 mt-0.5" />
            <p className="text-sm text-warning-700">
              Totals below are in ₹ INR only.{' '}
              {stats.non_inr_payment_count > 0 && `${stats.non_inr_payment_count} payment${stats.non_inr_payment_count > 1 ? 's' : ''}`}
              {stats.non_inr_payment_count > 0 && stats.non_inr_invoice_count > 0 && ' and '}
              {stats.non_inr_invoice_count > 0 && `${stats.non_inr_invoice_count} invoice${stats.non_inr_invoice_count > 1 ? 's' : ''}`}
              {' '}in other currencies aren't included in these numbers.
            </p>
          </div>
        )}

        {loading || !stats ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stats.total_deals === 0 ? (
          <div className="card p-10 md:p-14 text-center max-w-xl mx-auto mt-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-5 h-5 text-brand-600" />
            </div>
            <h3 className="text-lg font-semibold text-ink-900">Let's add your first brand deal</h3>
            <p className="text-sm text-ink-500 mt-2 leading-relaxed">
              Once you add a deal, you'll see your pipeline, deliverables, and earnings show up right here. It only takes a minute — just the brand name and a few details to start.
            </p>
            <Button onClick={() => setFormOpen(true)} className="mt-6">
              <Plus className="w-4 h-4" /> Create your first deal
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
              <StatCard
                label="Active deals"
                value={String(stats.active_deals)}
                icon={Briefcase}
                accent="brand"
              />
              <StatCard
                label="Total earnings"
                value={formatINR(stats.total_earnings)}
                icon={Wallet}
                accent="success"
                trend={momChange !== null ? { value: `${Math.abs(momChange).toFixed(0)}% vs last month`, positive: momChange >= 0 } : null}
              />
              <StatCard
                label="Pending payments"
                value={formatINR(stats.pending_payments)}
                icon={AlertTriangle}
                accent="warning"
              />
              <StatCard
                label="Due this week"
                value={String(stats.deliverables_due)}
                icon={ListChecks}
                accent={stats.deliverables_due > 0 ? 'danger' : 'brand'}
              />
              <Link href="/usage-rights" className="block">
                <StatCard
                  label="Usage rights expiring soon"
                  value={String(expiringSoonCount)}
                  icon={ShieldCheck}
                  accent={expiringSoonCount > 0 ? 'warning' : 'brand'}
                />
              </Link>
            </div>

            <div className="grid lg:grid-cols-3 gap-4 mb-6">
              <div className="lg:col-span-2">
                <EarningsChart data={trend} />
              </div>
              <DeadlinesWidget items={deadlines} />
            </div>

            <PipelineChart data={pipeline} />
          </>
        )}
      </div>

      <DealFormModal open={formOpen} onOpenChange={setFormOpen} onSaved={loadAll} />
    </>
  )
}
