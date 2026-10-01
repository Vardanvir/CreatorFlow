'use client'
import { formatINR, formatDateShort, isOverdue } from '@/lib/utils'
import { Calendar, MoreVertical, Instagram, Youtube, Linkedin } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Deal } from '@/types'
import { cn } from '@/lib/utils'

const PLATFORM_ICONS: Record<string, any> = {
  Instagram: Instagram,
  YouTube: Youtube,
  LinkedIn: Linkedin,
}

interface DealCardProps {
  deal: Deal
  onClick: () => void
  onEdit: () => void
  onDelete: () => void
  dragHandleProps?: any
}

export function DealCard({ deal, onClick, onEdit, onDelete, dragHandleProps }: DealCardProps) {
  const Icon = deal.platform ? PLATFORM_ICONS[deal.platform] : null
  const overdue = isOverdue(deal.end_date) && !['paid', 'cancelled'].includes(deal.status)

  return (
    <div
      {...dragHandleProps}
      onClick={onClick}
      className="bg-surface-0 border border-surface-200 rounded-xl p-3.5 cursor-pointer hover:shadow-card-hover hover:border-surface-300 transition-all duration-150 group"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium text-sm text-ink-900 truncate">{deal.brand_name}</div>
          {deal.campaign_name && (
            <div className="text-xs text-ink-500 truncate mt-0.5">{deal.campaign_name}</div>
          )}
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-surface-100 transition-opacity shrink-0"
            >
              <MoreVertical className="w-3.5 h-3.5 text-ink-300" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50"
            >
              <DropdownMenu.Item
                onSelect={(e) => { onEdit() }}
                className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none"
              >
                Edit deal
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={(e) => { onDelete() }}
                className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none"
              >
                Delete deal
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <div className="flex items-center justify-between mt-3">
        <span className="font-semibold text-sm text-ink-900">{formatINR(deal.deal_value)}</span>
        {Icon && <Icon className="w-3.5 h-3.5 text-ink-300" />}
      </div>

      {deal.end_date && (
        <div className={cn(
          'flex items-center gap-1 mt-2 text-xs',
          overdue ? 'text-danger-500 font-medium' : 'text-ink-300'
        )}>
          <Calendar className="w-3 h-3" />
          {formatDateShort(deal.end_date)}
          {overdue && ' · overdue'}
        </div>
      )}
    </div>
  )
}
