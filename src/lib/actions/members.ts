'use server'
import { createServerClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import type { WorkspaceMember, WorkspaceRole } from '@/types'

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
 * Invite a member by email. The workspace_members table requires a real
 * user_id (not null), which means an invite can only succeed for an email
 * that already has a CreatorFlow account — there is no "pending invite for
 * someone who hasn't signed up yet" state in the current schema, and adding
 * one would need a new table/migration that wasn't approved for this phase.
 * If the email isn't found, we return a clear, honest error so the inviter
 * can ask that person to sign up first and try again, rather than silently
 * failing or pretending to send an email invite that doesn't exist.
 */
export async function inviteMemberByEmail(
  email: string,
  role: WorkspaceRole
): Promise<{ data: WorkspaceMember | null; error: string | null }> {
  try {
    const { supabase, workspaceId } = await getContext()

    const normalizedEmail = email.trim().toLowerCase()

    const { data: invitedProfile, error: lookupError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .ilike('email', normalizedEmail)
      .maybeSingle()

    if (lookupError) return { data: null, error: lookupError.message }

    if (!invitedProfile) {
      return {
        data: null,
        error: `No CreatorFlow account found for ${email}. Ask them to sign up first, then try inviting them again.`,
      }
    }

    const { data: existingMember } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', invitedProfile.id)
      .maybeSingle()

    if (existingMember) {
      return { data: null, error: `${email} is already a member of this workspace.` }
    }

    const { data, error } = await supabase
      .from('workspace_members')
      .insert({
        workspace_id: workspaceId,
        user_id: invitedProfile.id,
        role,
        invited_email: normalizedEmail,
        invited_at: new Date().toISOString(),
      })
      .select('*, profiles(id, email, full_name, avatar_url)')
      .single()

    if (error) return { data: null, error: error.message }

    revalidatePath('/settings')
    return { data: data as WorkspaceMember, error: null }
  } catch (e: any) {
    return { data: null, error: e.message || 'Failed to invite member' }
  }
}

export async function updateMemberRole(
  memberId: string,
  role: WorkspaceRole
): Promise<{ error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { error } = await supabase.from('workspace_members').update({ role }).eq('id', memberId)
    if (error) return { error: error.message }

    revalidatePath('/settings')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to update role' }
  }
}

export async function removeMember(memberId: string): Promise<{ error: string | null }> {
  try {
    const { supabase } = await getContext()
    const { error } = await supabase.from('workspace_members').delete().eq('id', memberId)
    if (error) return { error: error.message }

    revalidatePath('/settings')
    return { error: null }
  } catch (e: any) {
    return { error: e.message || 'Failed to remove member' }
  }
}

export async function fetchWorkspaceMembers(): Promise<{ data: WorkspaceMember[]; error: string | null }> {
  try {
    const { supabase, workspaceId } = await getContext()
    const { data, error } = await supabase
      .from('workspace_members')
      .select('*, profiles(id, email, full_name, avatar_url)')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true })

    if (error) return { data: [], error: error.message }
    return { data: (data || []) as WorkspaceMember[], error: null }
  } catch (e: any) {
    return { data: [], error: e.message || 'Failed to load members' }
  }
}
