'use client'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Topbar } from '@/components/layout/topbar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { createClient } from '@/lib/supabase'
import {
  formatINR, formatDate, DEAL_STATUS_CONFIG, DELIVERABLE_STATUS_CONFIG,
  INVOICE_STATUS_CONFIG, isOverdue
} from '@/lib/utils'
import { deleteDeal } from '@/lib/actions/deals'
import { DealFormModal } from '@/components/deals/deal-form-modal'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  ArrowLeft, Pencil, Trash2, Building2, Mail, Calendar,
  ShieldCheck, ListChecks, Receipt, ExternalLink, Plus
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { Deal } from '@/types'
import { cn } from '@/lib/utils'
import { DeliverableFormModal } from '@/components/deliverables/deliverable-form-modal'
import { DeliverableRow } from '@/components/deliverables/deliverable-row'
import { deleteDeliverable } from '@/lib/actions/deliverables'
import { InvoiceFormModal } from '@/components/invoices/invoice-form-modal'
import { InvoiceRow } from '@/components/invoices/invoice-row'
import { InvoicePrintView } from '@/components/invoices/invoice-print-view'
import { deleteInvoice } from '@/lib/actions/invoices'
import { UsageRightsFormModal } from '@/components/usage-rights/usage-rights-form-modal'
import { UsageRightsRow } from '@/components/usage-rights/usage-rights-row'
import { deleteUsageRights, updateUsageRights } from '@/lib/actions/usage-rights'

export default function DealDetailPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const dealId = params.id as string

  const [deal, setDeal] = useState<Deal | null>(null)
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [tab, setTab] = useState<'deliverables' | 'invoices' | 'usage_rights'>('deliverables')
  const [deliverableFormOpen, setDeliverableFormOpen] = useState(false)
  const [editingDeliverable, setEditingDeliverable] = useState<any | null>(null)
  const [deletingDeliverable, setDeletingDeliverable] = useState<any | null>(null)
  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<any | null>(null)
  const [deletingInvoice, setDeletingInvoice] = useState<any | null>(null)
  const [printingInvoice, setPrintingInvoice] = useState<any | null>(null)
  const [usageRightsFormOpen, setUsageRightsFormOpen] = useState(false)
  const [editingUsageRights, setEditingUsageRights] = useState<any | null>(null)
  const [deletingUsageRights, setDeletingUsageRights] = useState<any | null>(null)

  useEffect(() => {
    loadDeal()
  }, [dealId])

  async function loadDeal() {
    setLoading(true)
    const { data, error } = await supabase
      .from('deals')
      .select('*, deliverables(*), invoices(*, payments(*)), usage_rights(*)')
      .eq('id', dealId)
      .single()

    if (error || !data) {
      toast.error('Deal not found')
      router.push('/deals')
      return
    }
    setDeal(data as any)
    setLoading(false)
  }

  async function handleDelete() {
    const result = await deleteDeal(dealId)
    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Deal deleted')
    router.push('/deals')
  }

  if (loading || !deal) {
    return (
      <>
        <Topbar title="Deal" />
        <div className="flex items-center justify-center py-24">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </>
    )
  }

  const config = DEAL_STATUS_CONFIG[deal.status]
  const deliverables = (deal as any).deliverables || []
  const invoices = (deal as any).invoices || []
  const usageRights = (deal as any).usage_rights || []
  const overdue = isOverdue(deal.end_date) && !['paid', 'cancelled'].includes(deal.status)

  return (
    <>
      <Topbar
        title="Deal details"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="w-4 h-4" /> Edit
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      <div className="p-4 md:p-6 max-w-5xl">
        <button
          onClick={() => router.push('/deals')}
          className="flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-700 mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to deals
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-semibold text-ink-900">{deal.brand_name}</h2>
              <Badge className={config.color}>{config.label}</Badge>
            </div>
            {deal.campaign_name && <p className="text-ink-500 mt-1">{deal.campaign_name}</p>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold text-ink-900">{formatINR(deal.deal_value)}</div>
            <div className="text-xs text-ink-300">{deal.currency}</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-ink-300 mb-1">
              <Building2 className="w-3.5 h-3.5" /> Contact
            </div>
            <div className="text-sm font-medium text-ink-900">{deal.brand_contact_name || '—'}</div>
            {deal.brand_contact_email && (
              <div className="text-xs text-ink-500 mt-0.5 flex items-center gap-1">
                <Mail className="w-3 h-3" /> {deal.brand_contact_email}
              </div>
            )}
          </Card>
          <Card className="p-4">
            <div className="text-xs text-ink-300 mb-1">Platform</div>
            <div className="text-sm font-medium text-ink-900">{deal.platform || '—'}</div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-ink-300 mb-1">
              <Calendar className="w-3.5 h-3.5" /> Start date
            </div>
            <div className="text-sm font-medium text-ink-900">{formatDate(deal.start_date)}</div>
          </Card>
          <Card className={cn('p-4', overdue && 'border-danger-200 bg-danger-50/30')}>
            <div className="flex items-center gap-1.5 text-xs text-ink-300 mb-1">
              <Calendar className="w-3.5 h-3.5" /> Due date
            </div>
            <div className={cn('text-sm font-medium', overdue ? 'text-danger-700' : 'text-ink-900')}>
              {formatDate(deal.end_date)} {overdue && '· overdue'}
            </div>
          </Card>
        </div>

        {deal.notes && (
          <Card className="p-4 mb-6">
            <div className="text-xs text-ink-300 mb-1.5">Notes</div>
            <p className="text-sm text-ink-700 whitespace-pre-wrap">{deal.notes}</p>
          </Card>
        )}

        <div className="flex items-center gap-1 border-b border-surface-200 mb-5">
          {[
            { key: 'deliverables', label: 'Deliverables', icon: ListChecks, count: deliverables.length },
            { key: 'invoices', label: 'Invoices', icon: Receipt, count: invoices.length },
            { key: 'usage_rights', label: 'Usage Rights', icon: ShieldCheck, count: usageRights.length },
          ].map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
                tab === key ? 'border-brand-500 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-700'
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
              {count > 0 && <span className="text-xs text-ink-300">{count}</span>}
            </button>
          ))}
        </div>

        {tab === 'deliverables' && (
          <div>
            <div className="flex justify-end mb-3">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => { setEditingDeliverable(null); setDeliverableFormOpen(true) }}
              >
                <Plus className="w-3.5 h-3.5" /> Add deliverable
              </Button>
            </div>
            <div className="space-y-2">
              {deliverables.length === 0 ? (
                <EmptyTabState text="No deliverables added yet for this deal." />
              ) : (
                deliverables.map((dl: any) => (
                  <DeliverableRow
                    key={dl.id}
                    deliverable={{ ...dl, deals: { id: deal.id, brand_name: deal.brand_name } }}
                    onEdit={() => { setEditingDeliverable(dl); setDeliverableFormOpen(true) }}
                    onDelete={() => setDeletingDeliverable(dl)}
                    onStatusChange={() => loadDeal()}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'invoices' && (
          <div>
            {printingInvoice && (
              <div className="hidden print:block fixed inset-0 bg-white z-[9999]">
                <InvoicePrintView invoice={printingInvoice} />
              </div>
            )}
            <div className="flex justify-end mb-3">
              <Button size="sm" variant="secondary" onClick={() => { setEditingInvoice(null); setInvoiceFormOpen(true) }}>
                <Plus className="w-3.5 h-3.5" /> Create invoice
              </Button>
            </div>
            <div className="space-y-2">
              {invoices.length === 0 ? (
                <EmptyTabState text="No invoices created yet for this deal." />
              ) : (
                invoices.map((inv: any) => (
                  <InvoiceRow
                    key={inv.id}
                    invoice={{ ...inv, deal: { id: deal.id, brand_name: deal.brand_name } }}
                    onEdit={() => { setEditingInvoice(inv); setInvoiceFormOpen(true) }}
                    onDelete={() => setDeletingInvoice(inv)}
                    onStatusChange={() => loadDeal()}
                    onPrint={() => { setPrintingInvoice(inv); setTimeout(() => window.print(), 300) }}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'usage_rights' && (
          <div>
            <div className="flex justify-end mb-3">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => { setEditingUsageRights(null); setUsageRightsFormOpen(true) }}
              >
                <Plus className="w-3.5 h-3.5" /> Add grant
              </Button>
            </div>
            <div className="space-y-2">
              {usageRights.length === 0 ? (
                <EmptyTabState text="No usage rights tracked yet for this deal." />
              ) : (
                usageRights.map((ur: any) => (
                  <UsageRightsRow
                    key={ur.id}
                    grant={{ ...ur, deals: { id: deal.id, brand_name: deal.brand_name }, deliverables: deliverables.find((d: any) => d.id === ur.deliverable_id) }}
                    onEdit={() => { setEditingUsageRights(ur); setUsageRightsFormOpen(true) }}
                    onDelete={() => setDeletingUsageRights(ur)}
                    onRenew={async () => {
                      const result = await updateUsageRights(ur.id, { start_date: new Date().toISOString().slice(0, 10) })
                      if (result.error) { toast.error(result.error); return }
                      toast.success('Renewed — start date reset to today')
                      loadDeal()
                    }}
                    showDealLink={false}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <DealFormModal open={editOpen} onOpenChange={setEditOpen} deal={deal} onSaved={loadDeal} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this deal?"
        description="This will permanently delete this deal and all its deliverables and invoices. This can't be undone."
        confirmLabel="Delete deal"
        onConfirm={handleDelete}
      />

      <DeliverableFormModal
        open={deliverableFormOpen}
        onOpenChange={setDeliverableFormOpen}
        deliverable={editingDeliverable}
        deals={[{ id: deal.id, brand_name: deal.brand_name, campaign_name: deal.campaign_name }]}
        defaultDealId={deal.id}
        onSaved={loadDeal}
      />
      <ConfirmDialog
        open={!!deletingDeliverable}
        onOpenChange={(open) => !open && setDeletingDeliverable(null)}
        title="Delete this deliverable?"
        description={`This will permanently delete "${deletingDeliverable?.title}". This can't be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deletingDeliverable) return
          const result = await deleteDeliverable(deletingDeliverable.id, deal.id)
          if (result.error) {
            toast.error(result.error)
            return
          }
          toast.success('Deliverable deleted')
          setDeletingDeliverable(null)
          loadDeal()
        }}
      />
      <InvoiceFormModal
        open={invoiceFormOpen}
        onOpenChange={setInvoiceFormOpen}
        invoice={editingInvoice}
        deals={[{ id: deal.id, brand_name: deal.brand_name, campaign_name: deal.campaign_name, brand_contact_name: deal.brand_contact_name, brand_contact_email: deal.brand_contact_email }]}
        defaultDealId={deal.id}
        onSaved={loadDeal}
      />
      <ConfirmDialog
        open={!!deletingInvoice}
        onOpenChange={o => !o && setDeletingInvoice(null)}
        title="Delete this invoice?"
        description={`Invoice ${deletingInvoice?.invoice_number} will be permanently deleted.`}
        confirmLabel="Delete invoice"
        onConfirm={async () => {
          if (!deletingInvoice) return
          const result = await deleteInvoice(deletingInvoice.id, deal.id)
          if (result.error) { toast.error(result.error); return }
          toast.success('Invoice deleted')
          setDeletingInvoice(null)
          loadDeal()
        }}
      />
      <UsageRightsFormModal
        open={usageRightsFormOpen}
        onOpenChange={setUsageRightsFormOpen}
        grant={editingUsageRights}
        deals={[{ id: deal.id, brand_name: deal.brand_name, campaign_name: deal.campaign_name }]}
        deliverables={deliverables.map((d: any) => ({ id: d.id, deal_id: deal.id, title: d.title }))}
        defaultDealId={deal.id}
        onSaved={loadDeal}
      />
      <ConfirmDialog
        open={!!deletingUsageRights}
        onOpenChange={(open) => !open && setDeletingUsageRights(null)}
        title="Delete this usage rights grant?"
        description="This will permanently delete this grant. This can't be undone."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deletingUsageRights) return
          const result = await deleteUsageRights(deletingUsageRights.id, deal.id)
          if (result.error) { toast.error(result.error); return }
          toast.success('Usage rights grant deleted')
          setDeletingUsageRights(null)
          loadDeal()
        }}
      />
    </>
  )
}

function EmptyTabState({ text }: { text: string }) {
  return (
    <div className="border border-dashed border-surface-200 rounded-2xl py-12 text-center">
      <p className="text-sm text-ink-500">{text}</p>
    </div>
  )
}
