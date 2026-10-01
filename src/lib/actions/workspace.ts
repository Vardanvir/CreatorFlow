'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { Workspace } from '@/types'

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

export interface WorkspaceProfileInput {
  name: string
  type: 'creator' | 'agency'
  legal_name: string | null
  gst_registered: boolean
  gst_number: string | null
  pan_number: string | null
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  pincode: string | null
  country: string
}

/**
 * Updates the workspace's identity, tax, and address fields — the same
 * fields onboarding writes once, now editable afterward. This is also what
 * closes the invoice bill-from bug: legal_name/address_line1/2/pincode had
 * no write path anywhere before this action existed.
 *
 * RLS already restricts this to owner/admin via the existing
 * `workspaces_update_admin` policy (migration 005) — this action does not
 * introduce any new permission logic, it relies on the policy already there.
 */
export async function updateWorkspaceProfile(
  input: WorkspaceProfileInput
): Promise<{ data: Workspace | null; error: string | null }> {
  try {
    const { supabase, workspaceId } = await getContext()

    const { data, error } = await supabase
      .from('workspaces')
      .update({
        name: input.name,
        type: input.type,
        legal_name: input.legal_name,
        gst_registered: input.gst_registered,
        gst_number: input.gst_registered ? input.gst_number : null,
        pan_number: input.pan_number,
        address_line1: input.address_line1,
        address_line2: input.address_line2,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        country: input.country,
      })
      .eq('id', workspaceId)
      .select('*')
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/settings')
    return { data: data as Workspace, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update workspace profile' }
  }
}

export interface WorkspacePaymentDetailsInput {
  upi_id: string | null
  bank_account_name: string | null
  bank_account_number: string | null
  bank_ifsc: string | null
  bank_name: string | null
  default_currency: string
  invoice_prefix: string
}

/**
 * Updates payment-collection details (UPI/bank) plus the two previously
 * orphan fields `default_currency` and `invoice_prefix` — both were typed
 * and read elsewhere (invoice form's currency default, invoice numbering)
 * but had no write path anywhere before this action existed.
 *
 * Same RLS policy as updateWorkspaceProfile (`workspaces_update_admin`,
 * migration 005) — no new permission logic introduced here.
 */
export async function updateWorkspacePaymentDetails(
  input: WorkspacePaymentDetailsInput
): Promise<{ data: Workspace | null; error: string | null }> {
  try {
    const { supabase, workspaceId } = await getContext()

    const { data, error } = await supabase
      .from('workspaces')
      .update({
        upi_id: input.upi_id,
        bank_account_name: input.bank_account_name,
        bank_account_number: input.bank_account_number,
        bank_ifsc: input.bank_ifsc,
        bank_name: input.bank_name,
        default_currency: input.default_currency,
        invoice_prefix: input.invoice_prefix,
      })
      .eq('id', workspaceId)
      .select('*')
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/settings')
    return { data: data as Workspace, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to update payment details' }
  }
}
