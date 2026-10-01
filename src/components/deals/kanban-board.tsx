'use client'
import { useState } from 'react'
import { DealCard } from './deal-card'
import { DEAL_PIPELINE, DEAL_STATUS_CONFIG, formatINR } from '@/lib/utils'
import { updateDealStatus } from '@/lib/actions/deals'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { Deal, DealStatus } from '@/types'
import { Plus } from 'lucide-react'

interface KanbanBoardProps {
  deals: Deal[]
  onDealClick: (deal: Deal) => void
  onEditDeal: (deal: Deal) => void
  onDeleteDeal: (deal: Deal) => void
  onAddDeal: (status: DealStatus) => void
  onDealsChange: (deals: Deal[]) => void
}

export function KanbanBoard({ deals, onDealClick, onEditDeal, onDeleteDeal, onAddDeal, onDealsChange }: KanbanBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<DealStatus | null>(null)

  const columns = DEAL_PIPELINE

  function dealsForStatus(status: DealStatus) {
    return deals.filter((d) => d.status === status)
  }

  function columnTotal(status: DealStatus) {
    return dealsForStatus(status).reduce((sum, d) => sum + Number(d.deal_value), 0)
  }

  async function handleDrop(status: DealStatus) {
    if (!draggedId) return
    const deal = deals.find((d) => d.id === draggedId)
    if (!deal || deal.status === status) {
      setDraggedId(null)
      setDragOverStatus(null)
      return
    }

    // Optimistic update
    const updated = deals.map((d) => (d.id === draggedId ? { ...d, status } : d))
    onDealsChange(updated)
    setDraggedId(null)
    setDragOverStatus(null)

    const result = await updateDealStatus(draggedId, status)
    if (result.error) {
      toast.error('Could not update deal status')
      onDealsChange(deals) // revert
    } else {
      toast.success(`Moved to ${DEAL_STATUS_CONFIG[status].label}`)
    }
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 md:mx-0 md:px-0">
      {columns.map((status) => {
        const colDeals = dealsForStatus(status)
        const config = DEAL_STATUS_CONFIG[status]
        return (
          <div
            key={status}
            onDragOver={(e) => { e.preventDefault(); setDragOverStatus(status) }}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={(e) => { e.preventDefault(); handleDrop(status) }}
            className={cn(
              'flex flex-col w-[260px] shrink-0 rounded-2xl transition-colors',
              dragOverStatus === status ? 'bg-brand-50/60' : ''
            )}
          >
            <div className="flex items-center justify-between px-1 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', config.dot)} />
                <span className="text-xs font-semibold text-ink-700 uppercase tracking-wide truncate">{config.label}</span>
                <span className="text-xs text-ink-300 shrink-0">{colDeals.length}</span>
              </div>
              <button
                onClick={() => onAddDeal(status)}
                className="p-1 rounded-md text-ink-300 hover:text-ink-700 hover:bg-surface-100 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {colDeals.length > 0 && (
              <div className="px-1 pb-2 text-xs text-ink-300">{formatINR(columnTotal(status))}</div>
            )}

            <div className="flex-1 space-y-2 min-h-[80px]">
              {colDeals.map((deal) => (
                <div
                  key={deal.id}
                  draggable
                  onDragStart={() => setDraggedId(deal.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={cn(draggedId === deal.id && 'opacity-40')}
                >
                  <DealCard
                    deal={deal}
                    onClick={() => onDealClick(deal)}
                    onEdit={() => onEditDeal(deal)}
                    onDelete={() => onDeleteDeal(deal)}
                  />
                </div>
              ))}
              {colDeals.length === 0 && (
                <div className="border border-dashed border-surface-200 rounded-xl py-6 text-center text-xs text-ink-300">
                  No deals
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
