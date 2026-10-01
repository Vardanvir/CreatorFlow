'use client'
import { formatDate, USAGE_RIGHTS_SCOPE_CONFIG, USAGE_RIGHTS_URGENCY_CONFIG, getUsageRightsUrgency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Calendar, MoreVertical, RefreshCw } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import type { UsageRightsScope } from '@/types'

interface UsageRightsRowProps {
  grant: any
  onEdit: () => void
  onDelete: () => void
  onRenew: () => void
  showDealLink?: boolean
}

export function UsageRightsRow({ grant, onEdit, onDelete, onRenew, showDealLink = true }: UsageRightsRowProps) {
  const scopeConfig = USAGE_RIGHTS_SCOPE_CONFIG[grant.scope as UsageRightsScope]
  const urgency = getUsageRightsUrgency(grant)
  const urgencyConfig = USAGE_RIGHTS_URGENCY_CONFIG[urgency]
  const deal = grant.deals
  const deliverable = grant.deliverables
  const canRenew = urgency === 'expiring_soon' || urgency === 'expired'

  return (
    <div className="flex items-center gap-3 p-4 bg-surface-0 border border-surface-200 rounded-xl hover:border-surface-300 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-ink-900">{scopeConfig.label}</span>
          {showDealLink && deal && (
            <Link href={`/deals/${deal.id}`} className="text-xs text-brand-500 hover:text-brand-600 shrink-0">
              {deal.brand_name}
            </Link>
          )}
        </div>
        <div className="text-xs text-ink-500 mt-0.5 truncate">
          {deliverable ? deliverable.title : 'Whole deal'}
        </div>
      </div>

      <div className="flex items-center gap-1 text-xs text-ink-500 shrink-0">
        <Calendar className="w-3 h-3" />
        {grant.is_perpetual ? (
          <span>No expiry</span>
        ) : (
          <span className={cn(urgency === 'expired' && 'text-danger-500 font-medium')}>
            {formatDate(grant.start_date)} → {formatDate(grant.expiry_date)}
          </span>
        )}
      </div>

      <Badge className={cn(urgencyConfig.color, 'shrink-0')}>{urgencyConfig.label}</Badge>

      {canRenew && (
        <button
          onClick={onRenew}
          title="Renew — reset start date to today"
          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-brand-600 hover:bg-brand-50 transition-colors shrink-0"
        >
          <RefreshCw className="w-3 h-3" /> Renew
        </button>
      )}

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button className="p-1.5 rounded-md hover:bg-surface-100 shrink-0">
            <MoreVertical className="w-4 h-4 text-ink-300" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
            <DropdownMenu.Item onSelect={onEdit} className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none">
              Edit
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={onDelete} className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none">
              Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
