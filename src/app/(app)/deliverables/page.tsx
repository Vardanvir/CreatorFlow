'use client'
import { useState, useEffect, useMemo } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Plus, Search, X } from 'lucide-react'
import { DeliverableRow } from '@/components/deliverables/deliverable-row'
import { DeliverableFormModal } from '@/components/deliverables/deliverable-form-modal'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { fetchDeliverablesClient, fetchDealsForSelect } from '@/lib/queries/deliverables'
import { deleteDeliverable } from '@/lib/actions/deliverables'
import { isOverdue, DELIVERABLE_STATUS_CONFIG } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { DeliverableStatus } from '@/types'

export default function DeliverablesPage() {
  const [deliverables, setDeliverables] = useState<any[]>([])
  const [deals, setDeals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DeliverableStatus | 'all'>('all')
  const [dealFilter, setDealFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingDeliverable, setEditingDeliverable] = useState<any | null>(null)
  const [deletingDeliverable, setDeletingDeliverable] = useState<any | null>(null)

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    const [dlData, dealsData] = await Promise.all([fetchDeliverablesClient(), fetchDealsForSelect()])
    setDeliverables(dlData)
    setDeals(dealsData)
    setLoading(false)
  }

  const filtered = useMemo(() => {
    return deliverables.filter((dl) => {
      if (statusFilter !== 'all' && dl.status !== statusFilter) return false
      if (dealFilter && dl.deal_id !== dealFilter) return false
      if (search && !dl.title.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [deliverables, search, statusFilter, dealFilter])

  const groups = useMemo(() => {
    const overdue: any[] = []
    const dueSoon: any[] = []
    const later: any[] = []
    const done: any[] = []

    for (const dl of filtered) {
      if (dl.status === 'approved') {
        done.push(dl)
      } else if (isOverdue(dl.due_date)) {
        overdue.push(dl)
      } else if (dl.due_date) {
        const days = Math.ceil((new Date(dl.due_date).getTime() - Date.now()) / 86400000)
        if (days <= 7) dueSoon.push(dl)
        else later.push(dl)
      } else {
        later.push(dl)
      }
    }
    return { overdue, dueSoon, later, done }
  }, [filtered])

  function openEdit(dl: any) {
    setEditingDeliverable(dl)
    setFormOpen(true)
  }

  function openCreate() {
    setEditingDeliverable(null)
    setFormOpen(true)
  }

  async function handleDelete() {
    if (!deletingDeliverable) return
    const result = await deleteDeliverable(deletingDeliverable.id, deletingDeliverable.deal_id)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Deliverable deleted')
    setDeliverables((prev) => prev.filter((d) => d.id !== deletingDeliverable.id))
    setDeletingDeliverable(null)
  }

  function handleSaved(dl: any) {
    setDeliverables((prev) => {
      const exists = prev.some((d) => d.id === dl.id)
      if (exists) return prev.map((d) => (d.id === dl.id ? { ...d, ...dl, deals: d.deals } : d))
      const deal = deals.find((d) => d.id === dl.deal_id)
      return [{ ...dl, deals: deal }, ...prev]
    })
    loadAll()
  }

  function handleStatusChange(id: string, status: DeliverableStatus) {
    setDeliverables((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)))
  }

  const hasFilters = statusFilter !== 'all' || dealFilter !== ''

  return (
    <>
      <Topbar
        title="Deliverables"
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> New deliverable
          </Button>
        }
      />

      <div className="p-4 md:p-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search deliverables..." className="pl-9" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-3.5 h-3.5 text-ink-300 hover:text-ink-500" />
              </button>
            )}
          </div>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as DeliverableStatus | 'all')} className="sm:w-44">
            <option value="all">All statuses</option>
            {Object.entries(DELIVERABLE_STATUS_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </Select>

          <Select value={dealFilter} onChange={(e) => setDealFilter(e.target.value)} className="sm:w-48">
            <option value="">All deals</option>
            {deals.map((d) => <option key={d.id} value={d.id}>{d.brand_name}</option>)}
          </Select>

          {hasFilters && (
            <button onClick={() => { setStatusFilter('all'); setDealFilter('') }} className="text-sm text-brand-500 hover:text-brand-600 font-medium px-2 whitespace-nowrap">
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
            <p className="text-sm text-ink-500">No deliverables found. {deals.length === 0 && 'Add a deal first to create deliverables.'}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.overdue.length > 0 && (
              <DeliverableGroup title="Overdue" items={groups.overdue} accentClass="text-danger-500" {...{ openEdit, setDeletingDeliverable, handleStatusChange }} />
            )}
            {groups.dueSoon.length > 0 && (
              <DeliverableGroup title="Due this week" items={groups.dueSoon} {...{ openEdit, setDeletingDeliverable, handleStatusChange }} />
            )}
            {groups.later.length > 0 && (
              <DeliverableGroup title="Later" items={groups.later} {...{ openEdit, setDeletingDeliverable, handleStatusChange }} />
            )}
            {groups.done.length > 0 && (
              <DeliverableGroup title="Approved" items={groups.done} {...{ openEdit, setDeletingDeliverable, handleStatusChange }} />
            )}
          </div>
        )}
      </div>

      <DeliverableFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        deliverable={editingDeliverable}
        deals={deals}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={!!deletingDeliverable}
        onOpenChange={(open) => !open && setDeletingDeliverable(null)}
        title="Delete this deliverable?"
        description={`This will permanently delete "${deletingDeliverable?.title}". This can't be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </>
  )
}

function DeliverableGroup({
  title, items, accentClass, openEdit, setDeletingDeliverable, handleStatusChange,
}: {
  title: string
  items: any[]
  accentClass?: string
  openEdit: (dl: any) => void
  setDeletingDeliverable: (dl: any) => void
  handleStatusChange: (id: string, status: DeliverableStatus) => void
}) {
  return (
    <div>
      <h3 className={`text-xs font-semibold uppercase tracking-wide mb-2.5 ${accentClass || 'text-ink-500'}`}>
        {title} <span className="text-ink-300">{items.length}</span>
      </h3>
      <div className="space-y-2">
        {items.map((dl) => (
          <DeliverableRow
            key={dl.id}
            deliverable={dl}
            onEdit={() => openEdit(dl)}
            onDelete={() => setDeletingDeliverable(dl)}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    </div>
  )
}
