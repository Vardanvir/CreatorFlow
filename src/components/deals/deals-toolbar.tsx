'use client'
import { Search, X, LayoutGrid, List } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/input'
import { DEAL_PIPELINE, DEAL_STATUS_CONFIG, PLATFORMS } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { DealStatus } from '@/types'

interface DealsToolbarProps {
  search: string
  onSearchChange: (v: string) => void
  statusFilter: DealStatus | 'all'
  onStatusFilterChange: (v: DealStatus | 'all') => void
  platformFilter: string
  onPlatformFilterChange: (v: string) => void
  view: 'kanban' | 'table'
  onViewChange: (v: 'kanban' | 'table') => void
}

export function DealsToolbar({
  search, onSearchChange, statusFilter, onStatusFilterChange,
  platformFilter, onPlatformFilterChange, view, onViewChange,
}: DealsToolbarProps) {
  const hasActiveFilters = statusFilter !== 'all' || platformFilter !== ''

  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-5">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-300" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search brand, campaign..."
          className="pl-9"
        />
        {search && (
          <button onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2">
            <X className="w-3.5 h-3.5 text-ink-300 hover:text-ink-500" />
          </button>
        )}
      </div>

      <Select
        value={statusFilter}
        onChange={(e) => onStatusFilterChange(e.target.value as DealStatus | 'all')}
        className="sm:w-44"
      >
        <option value="all">All stages</option>
        {DEAL_PIPELINE.map((s) => (
          <option key={s} value={s}>{DEAL_STATUS_CONFIG[s].label}</option>
        ))}
        <option value="cancelled">{DEAL_STATUS_CONFIG.cancelled.label}</option>
      </Select>

      <Select
        value={platformFilter}
        onChange={(e) => onPlatformFilterChange(e.target.value)}
        className="sm:w-40"
      >
        <option value="">All platforms</option>
        {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
      </Select>

      {hasActiveFilters && (
        <button
          onClick={() => { onStatusFilterChange('all'); onPlatformFilterChange('') }}
          className="text-sm text-brand-500 hover:text-brand-600 font-medium px-2 whitespace-nowrap"
        >
          Clear filters
        </button>
      )}

      <div className="sm:ml-auto flex items-center gap-1 bg-surface-100 rounded-xl p-1 self-start">
        <button
          onClick={() => onViewChange('kanban')}
          className={cn('p-1.5 rounded-lg transition-colors', view === 'kanban' ? 'bg-surface-0 shadow-sm text-ink-900' : 'text-ink-300 hover:text-ink-500')}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
        <button
          onClick={() => onViewChange('table')}
          className={cn('p-1.5 rounded-lg transition-colors', view === 'table' ? 'bg-surface-0 shadow-sm text-ink-900' : 'text-ink-300 hover:text-ink-500')}
        >
          <List className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
