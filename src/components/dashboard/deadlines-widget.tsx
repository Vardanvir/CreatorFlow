'use client'
import { formatDateShort, isOverdue } from '@/lib/utils'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface DeadlineItem {
  id: string
  title: string
  due_date: string
  brand_name?: string
  deal_id?: string
}

export function DeadlinesWidget({ items }: { items: DeadlineItem[] }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-ink-900">Coming up</h3>
        <Link href="/deliverables" className="text-xs text-brand-500 hover:text-brand-600 font-medium">
          View all
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-ink-300">Nothing due in the next 7 days.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 6).map((item) => {
            const overdue = isOverdue(item.due_date)
            return (
              <Link
                key={item.id}
                href={item.deal_id ? `/deals/${item.deal_id}` : '/deliverables'}
                className="flex items-center gap-3 group"
              >
                <div className={cn(
                  'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                  overdue ? 'bg-danger-50 text-danger-500' : 'bg-surface-100 text-ink-500'
                )}>
                  <Calendar className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-ink-900 truncate group-hover:text-brand-600">{item.title}</div>
                  {item.brand_name && <div className="text-xs text-ink-300 truncate">{item.brand_name}</div>}
                </div>
                <div className={cn('text-xs font-medium shrink-0', overdue ? 'text-danger-500' : 'text-ink-500')}>
                  {formatDateShort(item.due_date)}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
