'use client'
import { formatCurrency, formatDate, isOverdue, INVOICE_STATUS_CONFIG } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { MoreVertical, ChevronDown, Printer } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { updateInvoiceStatus } from '@/lib/actions/invoices'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { Invoice, InvoiceStatus } from '@/types'

interface InvoiceRowProps {
  invoice: Invoice & { deal?: any; payments?: any[] }
  onEdit: () => void
  onDelete: () => void
  onStatusChange: (id: string, status: InvoiceStatus) => void
  onPrint: () => void
}

export function InvoiceRow({ invoice, onEdit, onDelete, onStatusChange, onPrint }: InvoiceRowProps) {
  const config = INVOICE_STATUS_CONFIG[invoice.status]
  const pastDue = isOverdue(invoice.due_date) && (invoice.status === 'sent' || invoice.status === 'partially_paid')
  const receivedSoFar = (invoice.payments || []).filter((p: any) => p.status === 'received').reduce((s: number, p: any) => s + Number(p.amount), 0)
  const outstanding = Math.max(invoice.total_amount - receivedSoFar, 0)

  async function handleStatusChange(status: InvoiceStatus) {
    const result = await updateInvoiceStatus(invoice.id, status)
    if (result.error) { toast.error(result.error); return }
    onStatusChange(invoice.id, status)
    toast.success(`Invoice marked as ${INVOICE_STATUS_CONFIG[status].label}`)
  }

  return (
    <div className="flex items-center gap-3 p-4 bg-surface-0 border border-surface-200 rounded-xl hover:border-surface-300 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-ink-900 font-mono">{invoice.invoice_number}</span>
          <span className="text-sm text-ink-500">→</span>
          <span className="text-sm text-ink-700 truncate">{invoice.bill_to_name}</span>
          {invoice.deal && (
            <Link href={`/deals/${invoice.deal.id}`} className="text-xs text-brand-500 hover:text-brand-600 shrink-0">
              {invoice.deal.brand_name}
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="text-xs text-ink-300">Issued {formatDate(invoice.issued_date)}</span>
          <span className={cn('text-xs', pastDue ? 'text-danger-500 font-medium' : 'text-ink-300')}>
            Due {formatDate(invoice.due_date)}{pastDue ? ' · overdue' : ''}
          </span>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="text-sm font-semibold text-ink-900">{formatCurrency(invoice.total_amount, invoice.currency)}</div>
        {invoice.status === 'partially_paid' && (
          <div className="text-xs text-warning-700 font-medium">{formatCurrency(outstanding, invoice.currency)} due</div>
        )}
        {invoice.status !== 'partially_paid' && invoice.gst_applicable && (
          <div className="text-xs text-ink-300">incl. GST</div>
        )}
      </div>

      {/* Quick status change */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button className="shrink-0">
            <Badge className={cn(config.color, 'cursor-pointer hover:opacity-80 gap-1')}>
              {config.label} <ChevronDown className="w-3 h-3" />
            </Badge>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" className="min-w-[150px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
            {(['draft', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled'] as InvoiceStatus[]).map(s => (
              <DropdownMenu.Item key={s} onSelect={() => handleStatusChange(s)}
                className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none flex items-center gap-2">
                <span className={cn('w-1.5 h-1.5 rounded-full', INVOICE_STATUS_CONFIG[s].color.split(' ')[0])} />
                {INVOICE_STATUS_CONFIG[s].label}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <button onClick={onPrint} className="p-1.5 rounded-md hover:bg-surface-100 shrink-0" title="Print / PDF">
        <Printer className="w-4 h-4 text-ink-300 hover:text-ink-700" />
      </button>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button className="p-1.5 rounded-md hover:bg-surface-100 shrink-0">
            <MoreVertical className="w-4 h-4 text-ink-300" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" className="min-w-[140px] bg-surface-0 rounded-xl border border-surface-200 shadow-modal py-1.5 z-50">
            <DropdownMenu.Item onSelect={onEdit} className="px-3 py-1.5 text-sm text-ink-700 hover:bg-surface-50 cursor-pointer outline-none">Edit</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={onDelete} className="px-3 py-1.5 text-sm text-danger-700 hover:bg-danger-50 cursor-pointer outline-none">Delete</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
