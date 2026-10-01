'use client'
import { useState } from 'react'
import { formatINR, formatDate, DEAL_STATUS_CONFIG, isOverdue } from '@/lib/utils'
import { ArrowUpDown, MoreVertical } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Deal } from '@/types'

type SortKey = 'brand_name' | 'deal_value' | 'end_date' | 'status'

interface DealsTableProps {
  deals: Deal[]
  onDealClick: (deal: Deal) => void
  onEditDeal: (deal: Deal) => void
  onDeleteDeal: (deal: Deal) => void
}

export function DealsTable({ deals, onDealClick, onEditDeal, onDeleteDeal }: DealsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('end_date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sorted = [...deals].sort((a, b) => {
    let cmp = 0
    if (sortKey === 'brand_name') cmp = a.brand_name.localeCompare(b.brand_name)
    if (sortKey === 'deal_value') cmp = Number(a.deal_value) - Number(b.deal_value)
    if (sortKey === 'status') cmp = a.status.localeCompare(b.status)
    if (sortKey === 'end_date') {
      const aD = a.end_date ? new Date(a.end_date).getTime() : Infinity
      const bD = b.end_date ? new Date(b.end_date).getTime() : Infinity
      cmp = aD - bD
    }
    return sortDir === 'asc' ? cmp : -cmp
  })

  const SortHeader = ({ label, sortK }: { label: string; sortK: SortKey }) => (
    <button
      onClick={() => toggleSort(sortK)}
      className="flex items-center gap-1 text-xs font-medium text-ink-500 uppercase tracking-wide hover:text-ink-700"
    >
      {label}
      <ArrowUpDown className="w-3 h-3" />
    </button>
  )

  if (deals.length === 0) {
    return (
      <div className="border border-dashed border-surface-200 rounded-2xl py-16 text-center">
        <p className="text-sm text-ink-500">No deals match your filters.</p>
      </div>
    )
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-200">
              <th className="text-left px-4 py-3"><SortHeader label="Brand" sortK="brand_name" /></th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Campaign</th>
              <th className="text-left px-4 py-3 hidden lg:table-cell">Platform</th>
              <th className="text-left px-4 py-3"><SortHeader label="Value" sortK="deal_value" /></th>
              <th className="text-left px-4 py-3"><SortHeader label="Stage" sortK="status" /></th>
              <th className="text-left px-4 py-3"><SortHeader label="Due" sortK="end_date" /></th>
              <th className="px-4 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((deal) => {
              const config = DEAL_STATUS_CONFIG[deal.status]
              const overdue = isOverdue(deal.end_date) && !['paid', 'cancelled'].includes(deal.status)
              return (
                <tr
                  key={deal.id}
                  onClick={() => onDealClick(deal)}
                  className="border-b border-surface-100 last:border-0 hover:bg-surface-50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-ink-900">{deal.brand_name}</td>
                  <td className="px-4 py-3 text-ink-500 hidden md:table-cell">{deal.campaign_name || '—'}</td>
                  <td className="px-4 py-3 text-ink-500 hidden lg:table-cell">{deal.platform || '—'}</td>
                  <td className="px-4 py-3 font-medium text-ink-900">{formatINR(deal.deal_value)}</td>
                  <td className="px-4 py-3">
                    <Badge className={config.color}>{config.label}</Badge>
                  </td>
                  <td className={cn('px-4 py-3', overdue ? 'text-danger-500 font-medium' : 'text-ink-500')}>
                    {formatDate(deal.end_date)}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button className="p-1 rounded-md hover:bg-surface-100">
                          <MoreVertical className="w-4 h-4 text-ink-300" />
                        </button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
                          <DropdownMenu.Item onSelect={() => onEditDeal(deal)} className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none">
                            Edit deal
                          </DropdownMenu.Item>
                          <DropdownMenu.Item onSelect={() => onDeleteDeal(deal)} className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none">
                            Delete deal
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
