'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { Invoice, InvoiceLineItem, InvoiceStatus } from '@/types'

export interface InvoiceInput {
  deal_id?: string | null
  bill_to_name: string
  bill_to_email?: string | null
  bill_to_address?: string | null
  bill_to_gst_number?: string | null
  bill_from_name: string
  bill_from_address?: string | null
  bill_from_pan?: string | null
  bill_from_gst?: string | null
  line_items: InvoiceLineItem[]
  gst_applicable: boolean
  gst_inclusive?: boolean // true = line item rates already include GST; false/undefined = GST added on top
  gst_rate: number
  use_igst: boolean // true = IGST (interstate), false = CGST+SGST (intrastate)
  currency: string
  issued_date: string
  due_date: string
  payment_terms?: string | null
  notes?: string | null
}

async function getContext() {
  const supabase = createServerClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) throw new Error('Not authenticated')

  const { data: profile } = await supabase
    .from('profiles')
    .select('active_workspace_id')
    .eq('id', userData.user.id)
    .single()

  if (!profile?.active_workspace_id) throw new Error('No active workspace')
  return { supabase, workspaceId: profile.active_workspace_id as string, userId: userData.user.id }
}

/**
 * Computes subtotal/tax/total from line items, respecting GST inclusive vs
 * exclusive mode. Exclusive (default): line item amounts are the subtotal,
 * GST is added on top. Inclusive: line item amounts already contain GST,
 * so the subtotal and tax are derived backward from the total.
 */
function calculateGstTotals(lineItems: InvoiceLineItem[], gstApplicable: boolean, gstRate: number, gstInclusive: boolean, useIgst: boolean) {
  const lineItemSum = lineItems.reduce((s, li) => s + li.amount, 0)

  let subtotal: number
  let taxAmount: number

  if (!gstApplicable) {
    subtotal = lineItemSum
    taxAmount = 0
  } else if (gstInclusive) {
    subtotal = Math.round((lineItemSum / (1 + gstRate / 100)) * 100) / 100
    taxAmount = Math.round((lineItemSum - subtotal) * 100) / 100
  } else {
    subtotal = lineItemSum
    taxAmount = Math.round(subtotal * (gstRate / 100) * 100) / 100
  }

  const total = gstApplicable && gstInclusive ? lineItemSum : subtotal + taxAmount
  const cgst = !useIgst && gstApplicable ? Math.round(taxAmount / 2 * 100) / 100 : 0
  const sgst = cgst
  const igst = useIgst && gstApplicable ? taxAmount : 0

  return { subtotal, taxAmount, total, cgst, sgst, igst }
}

export async function createInvoice(
  input: InvoiceInput
): Promise<{ data: Invoice | null; error: string | null }> {
  try {
    const { supabase, workspaceId, userId } = await getContext()

    const { subtotal, taxAmount, total, cgst, sgst, igst } = calculateGstTotals(
      input.line_items, input.gst_applicable, input.gst_rate, input.gst_inclusive || false, input.use_igst
    )

    const { data, error } = await supabase
      .from('invoices')
      .insert({
        workspace_id: workspaceId,
        deal_id: input.deal_id || null,
        created_by: userId,
        invoice_number: '', // trigger assigns automatically
        status: 'draft' as InvoiceStatus,
        bill_to_name: input.bill_to_name,
        bill_to_email: input.bill_to_email || null,
        bill_to_address: input.bill_to_address || null,
        bill_to_gst_number: input.bill_to_gst_number || null,
        bill_from_name: input.bill_from_name,
        bill_from_address: input.bill_from_address || null,
        bill_from_pan: input.bill_from_pan || null,
        bill_from_gst: input.bill_from_gst || null,
        line_items: input.line_items,
        gst_applicable: input.gst_applicable,
        gst_rate: input.gst_rate,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        subtotal,
        tax_amount: taxAmount,
        total_amount: total,
        currency: input.currency,
        issued_date: input.issued_date,
        due_date: input.due_date,
        payment_terms: input.payment_terms || 'Due within 7 days of receipt',
        notes: input.notes || null,
      })
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    if (input.deal_id) revalidatePath(`/deals/${input.deal_id}`)
    return { data: data as Invoice, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to create invoice' }
  }
}

export async function updateInvoice(
  id: string,
  input: Partial<InvoiceInput>
): Promise<{ data: Invoice | null; error: string | null }> {
  try {
    const { supabase } = await getContext()

    const updates: Record<string, any> = { ...input }

    if (input.line_items !== undefined) {
      const { subtotal, taxAmount, total, cgst, sgst, igst } = calculateGstTotals(
        input.line_items,
        input.gst_applicable ?? false,
        input.gst_rate ?? 18,
        input.gst_inclusive || false,
        input.use_igst ?? true
      )
      updates.subtotal = subtotal
      updates.tax_amount = taxAmount
      updates.total_amount = total
      updates.cgst_amount = cgst
      updates.sgst_amount = sgst
      updates.igst_amount = igst
    }
    delete updates.use_igst
    delete updates.gst_inclusive

    const { data, error } = await supabase
      .from('invoices')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    if (data?.deal_id) revalidatePath(`/deals/${data.deal_id}`)
    return { data: data as Invoice, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update invoice' }
  }
}

export async function updateInvoiceStatus(
  id: string,
  status: InvoiceStatus
): Promise<{ data: Invoice | null; error: string | null }> {
  try {
    const { supabase } = await getContext()
    const updates: Record<string, any> = { status }
    if (status === 'paid') updates.paid_date = new Date().toISOString().slice(0, 10)

    const { data, error } = await supabase
      .from('invoices')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    return { data: data as Invoice, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update invoice status' }
  }
}

export async function deleteInvoice(id: string, dealId?: string | null): Promise<{ error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { error } = await supabase.from('invoices').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    if (dealId) revalidatePath(`/deals/${dealId}`)
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to delete invoice' }
  }
}
