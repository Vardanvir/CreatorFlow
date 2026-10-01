'use client'
import { formatDate, isOverdue, DELIVERABLE_STATUS_CONFIG } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Calendar, MoreVertical, ChevronDown } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
import { updateDeliverableStatus } from '@/lib/actions/deliverables'
import toast from 'react-hot-toast'
import Link from 'next/link'
import type { DeliverableStatus } from '@/types'

interface DeliverableRowProps {
  deliverable: any
  onEdit: () => void
  onDelete: () => void
  onStatusChange: (id: string, status: DeliverableStatus) => void
}

export function DeliverableRow({ deliverable, onEdit, onDelete, onStatusChange }: DeliverableRowProps) {
  const config = DELIVERABLE_STATUS_CONFIG[deliverable.status as keyof typeof DELIVERABLE_STATUS_CONFIG]
  const overdue = isOverdue(deliverable.due_date) && deliverable.status !== 'approved'
  const deal = deliverable.deals

  async function handleStatusChange(status: DeliverableStatus) {
    const result = await updateDeliverableStatus(deliverable.id, status)
    if (result.error) {
      toast.error(result.error)
      return
    }
    onStatusChange(deliverable.id, status)
    toast.success(`Marked as ${DELIVERABLE_STATUS_CONFIG[status].label}`)
  }

  return (
    <div className="flex items-center gap-3 p-4 bg-surface-0 border border-surface-200 rounded-xl hover:border-surface-300 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-ink-900 truncate">{deliverable.title}</span>
          {deal && (
            <Link href={`/deals/${deal.id}`} className="text-xs text-brand-500 hover:text-brand-600 shrink-0">
              {deal.brand_name}
            </Link>
          )}
        </div>
        <div className="text-xs text-ink-500 mt-0.5">
          {deliverable.type}{deliverable.platform ? ` · ${deliverable.platform}` : ''}
        </div>
      </div>

      {deliverable.due_date && (
        <div className={cn(
          'flex items-center gap-1 text-xs shrink-0',
          overdue ? 'text-danger-500 font-medium' : 'text-ink-500'
        )}>
          <Calendar className="w-3 h-3" />
          {formatDate(deliverable.due_date)}
        </div>
      )}

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button className="shrink-0">
            <Badge className={cn(config.color, 'cursor-pointer hover:opacity-80')}>
              {config.label} <ChevronDown className="w-3 h-3" />
            </Badge>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" className="min-w-[160px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
            {Object.entries(DELIVERABLE_STATUS_CONFIG).map(([key, cfg]) => (
              <DropdownMenu.Item
                key={key}
                onSelect={() => handleStatusChange(key as DeliverableStatus)}
                className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none flex items-center gap-2"
              >
                <span className={cn('w-1.5 h-1.5 rounded-full', cfg.color.split(' ')[0])} />
                {cfg.label}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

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
