export type DealStatus =
  | 'lead'
  | 'negotiating'
  | 'contract_sent'
  | 'signed'
  | 'content_in_progress'
  | 'submitted'
  | 'posted'
  | 'invoice_sent'
  | 'paid'
  | 'cancelled'

export type DeliverableStatus = 'pending' | 'in_progress' | 'submitted' | 'approved' | 'revision'
export type InvoiceStatus = 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled'
export type PaymentStatus = 'pending' | 'processing' | 'received' | 'failed'
export type PaymentMethod = 'upi' | 'bank_transfer' | 'razorpay' | 'paypal' | 'wise' | 'cash' | 'other'
export type UsageRightsScope = 'organic' | 'paid_ad' | 'whitelisting' | 'all_platforms'

export type WorkspaceRole = 'owner' | 'admin' | 'member'

export interface WorkspaceMember {
  id: string
  workspace_id: string
  user_id: string
  role: WorkspaceRole
  invited_email: string | null
  invited_at: string | null
  joined_at: string | null
  created_at: string
  profiles?: {
    id: string
    email: string
    full_name: string | null
    avatar_url: string | null
  }
}
export type NotificationType =
  | 'deliverable_due_soon'
  | 'deliverable_overdue'
  | 'invoice_overdue'
  | 'invoice_paid'
  | 'usage_rights_expiring'
  | 'usage_rights_expired'
  | 'payment_received'
  | 'deal_status_changed'

export interface Notification {
  id: string
  workspace_id: string
  user_id: string | null
  type: NotificationType
  title: string
  body: string | null
  deal_id: string | null
  deliverable_id: string | null
  invoice_id: string | null
  usage_rights_id: string | null
  is_read: boolean
  read_at: string | null
  created_at: string
  deals?: { id: string; brand_name: string } | null
}

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  creator_handle: string | null
  phone: string | null
  pan_number: string | null
  gst_number: string | null
  bank_account_name: string | null
  bank_account_number: string | null
  bank_ifsc: string | null
  bank_name: string | null
  upi_id: string | null
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  pincode: string | null
  active_workspace_id: string | null
  created_at: string
  updated_at: string
}

export interface Workspace {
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
  created_at: string
  updated_at: string
}

export interface Deal {
  id: string
  workspace_id: string
  created_by: string | null
  owner_id: string | null
  brand_name: string
  brand_contact_name: string | null
  brand_contact_email: string | null
  brand_contact_phone: string | null
  title: string
  description: string | null
  status: DealStatus
  deal_value: number
  currency: string
  platform: string | null
  campaign_name: string | null
  start_date: string | null
  end_date: string | null // "Due Date" in UI
  contract_url: string | null
  usage_rights_scope: UsageRightsScope | null
  usage_rights_duration_days: number | null
  usage_rights_start_date: string | null
  usage_rights_expiry: string | null
  notes: string | null
  created_at: string
  updated_at: string
  deliverables?: Deliverable[]
  invoices?: Invoice[]
  usage_rights?: UsageRights[]
}

export interface Deliverable {
  id: string
  deal_id: string
  workspace_id: string
  title: string
  description: string | null
  type: string
  platform: string | null
  status: DeliverableStatus
  due_date: string | null
  submitted_at: string | null
  approved_at: string | null
  content_url: string | null
  notes: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface InvoiceLineItem {
  description: string
  quantity: number
  rate: number
  amount: number
}

export interface Invoice {
  id: string
  workspace_id: string
  deal_id: string | null
  created_by: string | null
  invoice_number: string
  status: InvoiceStatus
  bill_to_name: string
  bill_to_email: string | null
  bill_to_address: string | null
  bill_to_gst_number: string | null
  bill_from_name: string
  bill_from_address: string | null
  bill_from_pan: string | null
  bill_from_gst: string | null
  line_items: InvoiceLineItem[]
  subtotal: number
  gst_applicable: boolean
  gst_rate: number
  cgst_amount: number
  sgst_amount: number
  igst_amount: number
  tax_amount: number
  total_amount: number
  currency: string
  issued_date: string
  due_date: string
  paid_date: string | null
  payment_terms: string | null
  notes: string | null
  pdf_url: string | null
  created_at: string
  updated_at: string
  deal?: Deal
  payments?: Payment[]
}

export interface Payment {
  id: string
  workspace_id: string
  invoice_id: string
  deal_id: string | null
  recorded_by: string | null
  amount: number
  currency: string
  status: PaymentStatus
  method: PaymentMethod
  transaction_id: string | null
  received_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
  invoice?: Invoice
  deal?: Deal
}

export interface UsageRights {
  id: string
  workspace_id: string
  deal_id: string
  deliverable_id: string | null
  scope: UsageRightsScope
  description: string | null
  start_date: string
  duration_days: number
  expiry_date: string | null
  is_perpetual: boolean
  notified_expiring: boolean
  notified_expired: boolean
  notes: string | null
  created_at: string
  updated_at: string
  deal?: Deal
  deliverable?: Deliverable
}

export interface DashboardStats {
  total_deals: number
  active_deals: number
  total_earnings: number
  pending_payments: number
  overdue_invoices: number
  deliverables_due: number
  this_month_earnings: number
  last_month_earnings: number
  non_inr_payment_count: number
  non_inr_invoice_count: number
}
