'use client'
import { useState, useEffect, useMemo } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { KanbanBoard } from '@/components/deals/kanban-board'
import { DealsTable } from '@/components/deals/deals-table'
import { DealsToolbar } from '@/components/deals/deals-toolbar'
import { DealFormModal } from '@/components/deals/deal-form-modal'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { fetchDealsClient } from '@/lib/queries/dashboard'
import { deleteDeal } from '@/lib/actions/deals'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import type { Deal, DealStatus } from '@/types'

export default function DealsPage() {
  const router = useRouter()
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'kanban' | 'table'>('kanban')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DealStatus | 'all'>('all')
  const [platformFilter, setPlatformFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null)
  const [defaultStatus, setDefaultStatus] = useState<DealStatus>('lead')
  const [deletingDeal, setDeletingDeal] = useState<Deal | null>(null)

  useEffect(() => {
    loadDeals()
  }, [])

  async function loadDeals() {
    setLoading(true)
    const data = await fetchDealsClient()
    setDeals(data)
    setLoading(false)
  }

  const filteredDeals = useMemo(() => {
    return deals.filter((deal) => {
      if (statusFilter !== 'all' && deal.status !== statusFilter) return false
      if (platformFilter && deal.platform !== platformFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const matches =
          deal.brand_name.toLowerCase().includes(q) ||
          (deal.campaign_name || '').toLowerCase().includes(q) ||
          (deal.title || '').toLowerCase().includes(q)
        if (!matches) return false
      }
      return true
    })
  }, [deals, search, statusFilter, platformFilter])

  function openCreate(status?: DealStatus) {
    setEditingDeal(null)
    setDefaultStatus(status || 'lead')
    setFormOpen(true)
  }

  function openEdit(deal: Deal) {
    setEditingDeal(deal)
    setFormOpen(true)
  }

  async function handleDelete() {
    if (!deletingDeal) return
    const result = await deleteDeal(deletingDeal.id)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Deal deleted')
    setDeals((prev) => prev.filter((d) => d.id !== deletingDeal.id))
    setDeletingDeal(null)
  }

  function handleSaved(deal: Deal) {
    setDeals((prev) => {
      const exists = prev.some((d) => d.id === deal.id)
      return exists ? prev.map((d) => (d.id === deal.id ? deal : d)) : [deal, ...prev]
    })
  }

  return (
    <>
      <Topbar
        title="Deals"
        actions={
          <Button onClick={() => openCreate()} size="md">
            <Plus className="w-4 h-4" /> New deal
          </Button>
        }
      />

      <div className="p-4 md:p-6">
        <DealsToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          platformFilter={platformFilter}
          onPlatformFilterChange={setPlatformFilter}
          view={view}
          onViewChange={setView}
        />

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : view === 'kanban' ? (
          <KanbanBoard
            deals={filteredDeals}
            onDealClick={(deal) => router.push(`/deals/${deal.id}`)}
            onEditDeal={openEdit}
            onDeleteDeal={setDeletingDeal}
            onAddDeal={openCreate}
            onDealsChange={setDeals}
          />
        ) : (
          <DealsTable
            deals={filteredDeals}
            onDealClick={(deal) => router.push(`/deals/${deal.id}`)}
            onEditDeal={openEdit}
            onDeleteDeal={setDeletingDeal}
          />
        )}
      </div>

      <DealFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        deal={editingDeal}
        defaultStatus={defaultStatus}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={!!deletingDeal}
        onOpenChange={(open) => !open && setDeletingDeal(null)}
        title="Delete this deal?"
        description={`This will permanently delete "${deletingDeal?.brand_name}" and all its deliverables and invoices. This can't be undone.`}
        confirmLabel="Delete deal"
        onConfirm={handleDelete}
      />
    </>
  )
}
