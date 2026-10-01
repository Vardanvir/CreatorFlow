'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import type { Profile } from '@/types'

interface Workspace {
  id: string
  name: string
  type: 'creator' | 'agency'
  logo_url: string | null
  legal_name: string | null
  pan_number: string | null
  gst_number: string | null
  gst_registered: boolean
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  pincode: string | null
  country: string
  upi_id: string | null
  bank_account_name: string | null
  bank_account_number: string | null
  bank_ifsc: string | null
  bank_name: string | null
  invoice_prefix: string
  invoice_number_seq: number
  default_currency: string
}

interface WorkspaceContextValue {
  workspace: Workspace | null
  profile: Profile | null
  role: 'owner' | 'admin' | 'member' | null
  loading: boolean
  refresh: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  workspace: null,
  profile: null,
  role: null,
  loading: true,
  refresh: async () => {},
})

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [role, setRole] = useState<'owner' | 'admin' | 'member' | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) {
      setLoading(false)
      return
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .single()

    if (profileData) {
      setProfile(profileData as Profile)

      if (profileData.active_workspace_id) {
        const { data: wsData } = await supabase
          .from('workspaces')
          .select('*')
          .eq('id', profileData.active_workspace_id)
          .single()
        if (wsData) setWorkspace(wsData as Workspace)

        const { data: memberData } = await supabase
          .from('workspace_members')
          .select('role')
          .eq('workspace_id', profileData.active_workspace_id)
          .eq('user_id', userData.user.id)
          .single()
        if (memberData) setRole(memberData.role)
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <WorkspaceContext.Provider value={{ workspace, profile, role, loading, refresh: load }}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  return useContext(WorkspaceContext)
}
