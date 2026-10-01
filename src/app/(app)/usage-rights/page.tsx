'use client'
import { useState, useEffect, useMemo } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Plus, Search, X } from 'lucide-react'
import { UsageRightsRow } from '@/components/usage-rights/usage-rights-row'
import { UsageRightsFormModal } from '@/components/usage-rights/usage-rights-form-modal'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { fetchUsageRightsClient } from '@/lib/queries/usage-rights'
import { fetchDealsForSelect, fetchDeliverablesClient } from '@/lib/queries/deliverables'
import { deleteUsageRights, updateUsageRights } from '@/lib/actions/usage-rights'
import { getUsageRightsUrgency, USAGE_RIGHTS_SCOPE_CONFIG } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { UsageRightsScope } from '@/types'

export default function UsageRightsPage() {
  const [grants, setGrants] = useState<any[]>([])
  const [deals, setDeals] = useState<any[]>([])
  const [deliverables, setDeliverables] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<UsageRightsScope | 'all'>('all')
  const [dealFilter, setDealFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingGrant, setEditingGrant] = useState<any | null>(null)
  const [deletingGrant, setDeletingGrant] = useState<any | null>(null)

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    const [grantsData, dealsData, deliverablesData] = await Promise.all([
      fetchUsageRightsClient(),
      fetchDealsForSelect(),
      fetchDeliverablesClient(),
    ])
    setGrants(grantsData)
    setDeals(dealsData)
    setDeliverables(deliverablesData)
    setLoading(false)
  }

  const filtered = useMemo(() => {
    return grants.filter((g) => {
      if (scopeFilter !== 'all' && g.scope !== scopeFilter) return false
      if (dealFilter && g.deal_id !== dealFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const matches =
          (g.deals?.brand_name || '').toLowerCase().includes(q) ||
          (g.deliverables?.title || '').toLowerCase().includes(q) ||
          (g.description || '').toLowerCase().includes(q)
        if (!matches) return false
      }
      return true
    })
  }, [grants, search, scopeFilter, dealFilter])

  const groups = useMemo(() => {
    const expired: any[] = []
    const expiringSoon: any[] = []
    const active: any[] = []
    const perpetual: any[] = []

    for (const g of filtered) {
      const urgency = getUsageRightsUrgency(g)
      if (urgency === 'expired') expired.push(g)
      else if (urgency === 'expiring_soon') expiringSoon.push(g)
      else if (urgency === 'perpetual') perpetual.push(g)
      else active.push(g)
    }
    return { expired, expiringSoon, active, perpetual }
  }, [filtered])

  function openCreate() {
    setEditingGrant(null)
    setFormOpen(true)
  }

  function openEdit(grant: any) {
    setEditingGrant(grant)
    setFormOpen(true)
  }

  // Renewal workflow (Option A, approved): editing the existing grant's
  // start_date to today. The expiry recalculates automatically via the
  // existing DB trigger. No history is preserved — this is a deliberate,
  // approved simplification, not an oversight.
  async function handleRenew(grant: any) {
    const result = await updateUsageRights(grant.id, { start_date: new Date().toISOString().slice(0, 10) })
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Renewed — start date reset to today')
    loadAll()
  }

  async function handleDelete() {
    if (!deletingGrant) return
    const result = await deleteUsageRights(deletingGrant.id, deletingGrant.deal_id)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Usage rights grant deleted')
    setGrants((prev) => prev.filter((g) => g.id !== deletingGrant.id))
    setDeletingGrant(null)
  }

  function handleSaved() {
    loadAll()
  }

  const hasFilters = scopeFilter !== 'all' || dealFilter !== ''

  return (
    <>
      <Topbar
        title="Usage Rights"
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> New grant
          </Button>
        }
      />

      <div className="p-4 md:p-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search brand or deliverable..." className="pl-9" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-3.5 h-3.5 text-ink-300 hover:text-ink-500" />
              </button>
            )}
          </div>

          <Select value={scopeFilter} onChange={(e) => setScopeFilter(e.target.value as UsageRightsScope | 'all')} className="sm:w-48">
            <option value="all">All scopes</option>
            {Object.entries(USAGE_RIGHTS_SCOPE_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </Select>

          <Select value={dealFilter} onChange={(e) => setDealFilter(e.target.value)} className="sm:w-48">
            <option value="">All deals</option>
            {deals.map((d) => <option key={d.id} value={d.id}>{d.brand_name}</option>)}
          </Select>

          {hasFilters && (
            <button onClick={() => { setScopeFilter('all'); setDealFilter('') }} className="text-sm text-brand-500 hover:text-brand-600 font-medium px-2 whitespace-nowrap">
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-dashed border-surface-200 rounded-2xl py-16 text-center">
            <p className="text-sm text-ink-500">
              {grants.length === 0
                ? <>No usage rights tracked yet. {deals.length === 0 ? 'Add a deal first, then log a grant from it.' : 'Add a grant from any deal to start tracking how long brands can use your content.'}</>
                : 'No grants match your filters.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.expired.length > 0 && (
              <UsageRightsGroup title="Expired" items={groups.expired} accentClass="text-danger-500" {...{ openEdit, setDeletingGrant, handleRenew }} />
            )}
            {groups.expiringSoon.length > 0 && (
              <UsageRightsGroup title="Expiring Soon" items={groups.expiringSoon} accentClass="text-warning-700" {...{ openEdit, setDeletingGrant, handleRenew }} />
            )}
            {groups.active.length > 0 && (
              <UsageRightsGroup title="Active" items={groups.active} {...{ openEdit, setDeletingGrant, handleRenew }} />
            )}
            {groups.perpetual.length > 0 && (
              <UsageRightsGroup title="Perpetual" items={groups.perpetual} {...{ openEdit, setDeletingGrant, handleRenew }} />
            )}
          </div>
        )}
      </div>

      <UsageRightsFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        grant={editingGrant}
        deals={deals}
        deliverables={deliverables}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={!!deletingGrant}
        onOpenChange={(open) => !open && setDeletingGrant(null)}
        title="Delete this usage rights grant?"
        description="This will permanently delete this grant. This can't be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </>
  )
}

function UsageRightsGroup({
  title, items, accentClass, openEdit, setDeletingGrant, handleRenew,
}: {
  title: string
  items: any[]
  accentClass?: string
  openEdit: (g: any) => void
  setDeletingGrant: (g: any) => void
  handleRenew: (g: any) => void
}) {
  return (
    <div>
      <h3 className={`text-xs font-semibold uppercase tracking-wide mb-2.5 ${accentClass || 'text-ink-500'}`}>
        {title} <span className="text-ink-300">{items.length}</span>
      </h3>
      <div className="space-y-2">
        {items.map((g) => (
          <UsageRightsRow
            key={g.id}
            grant={g}
            onEdit={() => openEdit(g)}
            onDelete={() => setDeletingGrant(g)}
            onRenew={() => handleRenew(g)}
          />
        ))}
      </div>
    </div>
  )
}
