'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { Payment, PaymentStatus, PaymentMethod } from '@/types'

export interface PaymentInput {
  invoice_id: string
  deal_id?: string | null
  amount: number
  currency?: string
  status?: PaymentStatus
  method: PaymentMethod
  transaction_id?: string | null
  received_date?: string | null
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

export async function createPayment(input: PaymentInput): Promise<{ data: Payment | null; error: string | null }> {
  try {
    const { supabase, workspaceId, userId } = await getContext()

    // Fetch deal_id from invoice if not provided
    let dealId = input.deal_id
    if (!dealId) {
      const { data: inv } = await supabase.from('invoices').select('deal_id').eq('id', input.invoice_id).single()
      dealId = inv?.deal_id || null
    }

    const { data, error } = await supabase
      .from('payments')
      .insert({
        workspace_id: workspaceId,
        invoice_id: input.invoice_id,
        deal_id: dealId,
        recorded_by: userId,
        amount: input.amount,
        currency: input.currency || 'INR',
        status: input.status || 'received',
        method: input.method,
        transaction_id: input.transaction_id || null,
        received_date: input.received_date || new Date().toISOString().slice(0, 10),
        notes: input.notes || null,
      })
      .select()
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/payments')
    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    if (dealId) revalidatePath(`/deals/${dealId}`)
    return { data: data as Payment, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to record payment' }
  }
}

export async function updatePayment(id: string, input: Partial<PaymentInput>): Promise<{ data: Payment | null; error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { data, error } = await supabase.from('payments').update(input).eq('id', id).select().single()
    if (error) return { data: null, error: error.message }

    revalidatePath('/payments')
    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    return { data: data as Payment, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update payment' }
  }
}

export async function deletePayment(id: string): Promise<{ error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { error } = await supabase.from('payments').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/payments')
    revalidatePath('/invoices')
    revalidatePath('/dashboard')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to delete payment' }
  }
}
