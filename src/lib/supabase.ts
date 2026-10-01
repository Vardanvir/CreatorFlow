import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

export const createClient = () => createClientComponentClient()

export type Database = {
  public: {
    Tables: {
      profiles: { Row: any; Insert: any; Update: any }
      deals: { Row: any; Insert: any; Update: any }
      deliverables: { Row: any; Insert: any; Update: any }
      invoices: { Row: any; Insert: any; Update: any }
      payments: { Row: any; Insert: any; Update: any }
    }
  }
}
