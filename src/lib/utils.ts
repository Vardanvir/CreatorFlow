import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, isAfter, isBefore, parseISO } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(date: string | null): string {
  if (!date) return '—'
  try {
    return format(parseISO(date), 'dd MMM yyyy')
  } catch {
    return '—'
  }
}

export function formatDateShort(date: string | null): string {
  if (!date) return '—'
  try {
    return format(parseISO(date), 'dd MMM')
  } catch {
    return '—'
  }
}

export function formatRelative(date: string | null): string {
  if (!date) return '—'
  try {
    return formatDistanceToNow(parseISO(date), { addSuffix: true })
  } catch {
    return '—'
  }
}

export function isOverdue(date: string | null): boolean {
  if (!date) return false
  try {
    return isBefore(parseISO(date), new Date())
  } catch {
    return false
  }
}

export function getDaysUntil(date: string | null): number | null {
  if (!date) return null
  try {
    const diff = parseISO(date).getTime() - new Date().getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  } catch {
    return null
  }
}

export function generateInvoiceNumber(count: number): string {
  const year = new Date().getFullYear()
  const month = String(new Date().getMonth() + 1).padStart(2, '0')
  return `INV-${year}${month}-${String(count + 1).padStart(4, '0')}`
}

export const DEAL_PIPELINE: DealStatusKey[] = [
  'lead', 'negotiating', 'contract_sent', 'signed',
  'content_in_progress', 'submitted', 'posted', 'invoice_sent', 'paid',
]

export type DealStatusKey =
  | 'lead' | 'negotiating' | 'contract_sent' | 'signed'
  | 'content_in_progress' | 'submitted' | 'posted' | 'invoice_sent' | 'paid' | 'cancelled'

export const DEAL_STATUS_CONFIG: Record<DealStatusKey, { label: string; color: string; dot: string }> = {
  lead: { label: 'Lead', color: 'bg-ink-100 text-ink-500', dot: 'bg-ink-400' },
  negotiating: { label: 'Negotiating', color: 'bg-warning-50 text-warning-700', dot: 'bg-warning-500' },
  contract_sent: { label: 'Contract Sent', color: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  signed: { label: 'Signed', color: 'bg-brand-50 text-brand-700', dot: 'bg-brand-500' },
  content_in_progress: { label: 'Content In Progress', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  submitted: { label: 'Submitted', color: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  posted: { label: 'Posted', color: 'bg-teal-50 text-teal-700', dot: 'bg-teal-500' },
  invoice_sent: { label: 'Invoice Sent', color: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500' },
  paid: { label: 'Paid', color: 'bg-success-50 text-success-700', dot: 'bg-success-500' },
  cancelled: { label: 'Cancelled', color: 'bg-danger-50 text-danger-700', dot: 'bg-danger-500' },
}

export const DELIVERABLE_STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-ink-100 text-ink-500' },
  in_progress: { label: 'In Progress', color: 'bg-brand-50 text-brand-700' },
  submitted: { label: 'Submitted', color: 'bg-warning-50 text-warning-700' },
  approved: { label: 'Approved', color: 'bg-success-50 text-success-700' },
  revision: { label: 'Needs Revision', color: 'bg-danger-50 text-danger-700' },
}

export const INVOICE_STATUS_CONFIG = {
  draft: { label: 'Draft', color: 'bg-ink-100 text-ink-500' },
  sent: { label: 'Sent', color: 'bg-brand-50 text-brand-700' },
  partially_paid: { label: 'Partially Paid', color: 'bg-amber-50 text-amber-700' },
  paid: { label: 'Paid', color: 'bg-success-50 text-success-700' },
  overdue: { label: 'Overdue', color: 'bg-danger-50 text-danger-700' },
  cancelled: { label: 'Cancelled', color: 'bg-ink-100 text-ink-500' },
}

export const PLATFORMS = [
  'Instagram', 'YouTube', 'Twitter/X', 'LinkedIn', 'Facebook',
  'Snapchat', 'Moj', 'Josh', 'ShareChat', 'Podcast', 'Blog', 'Other'
]

export const DELIVERABLE_TYPES = [
  'Instagram Post', 'Instagram Reel', 'Instagram Story', 'Instagram Carousel',
  'YouTube Video', 'YouTube Short', 'Twitter Post', 'LinkedIn Post',
  'Blog Article', 'Podcast Episode', 'Live Session', 'Other'
]

export type PaymentMethodKey = 'upi' | 'bank_transfer' | 'razorpay' | 'paypal' | 'wise' | 'cash' | 'other'

export const PAYMENT_METHOD_CONFIG: Record<PaymentMethodKey, { label: string; icon: string }> = {
  upi:          { label: 'UPI',           icon: '📲' },
  bank_transfer:{ label: 'Bank Transfer', icon: '🏦' },
  razorpay:     { label: 'Razorpay',      icon: '💳' },
  paypal:       { label: 'PayPal',        icon: '🌐' },
  wise:         { label: 'Wise',          icon: '🌍' },
  cash:         { label: 'Cash',          icon: '💵' },
  other:        { label: 'Other',         icon: '💰' },
}

export const PAYMENT_STATUS_CONFIG = {
  pending:    { label: 'Pending',    color: 'bg-ink-100 text-ink-500' },
  processing: { label: 'Processing', color: 'bg-brand-50 text-brand-700' },
  received:   { label: 'Received',   color: 'bg-success-50 text-success-700' },
  failed:     { label: 'Failed',     color: 'bg-danger-50 text-danger-700' },
}

export type UsageRightsScopeKey = 'organic' | 'paid_ad' | 'whitelisting' | 'all_platforms'

export const USAGE_RIGHTS_SCOPE_CONFIG: Record<UsageRightsScopeKey, { label: string; description: string; color: string }> = {
  organic:      { label: 'Organic Usage',  description: 'Brand can repost/share the content organically on their own channels', color: 'bg-brand-50 text-brand-700' },
  paid_ad:      { label: 'Paid Ad Usage',  description: 'Brand can run the content as a paid advertisement', color: 'bg-warning-50 text-warning-700' },
  whitelisting: { label: 'Whitelisting',   description: 'Brand can run paid ads through your creator account/handle', color: 'bg-violet-50 text-violet-700' },
  all_platforms:{ label: 'All Platforms',  description: 'Unlimited usage across all channels, organic and paid', color: 'bg-danger-50 text-danger-700' },
}

// Keep legacy export for any remaining references
export const USAGE_RIGHTS = {
  organic:       'Organic Usage',
  paid_ad:       'Paid Ad Usage',
  whitelisting:  'Whitelisting',
  all_platforms: 'All Platforms',
}

export type UsageRightsUrgency = 'perpetual' | 'expired' | 'expiring_soon' | 'active'

export const USAGE_RIGHTS_URGENCY_CONFIG: Record<UsageRightsUrgency, { label: string; color: string; dot: string }> = {
  perpetual:      { label: 'Perpetual',      color: 'bg-ink-100 text-ink-500',       dot: 'bg-ink-400' },
  expired:        { label: 'Expired',        color: 'bg-danger-50 text-danger-700',  dot: 'bg-danger-500' },
  expiring_soon:  { label: 'Expiring Soon',  color: 'bg-warning-50 text-warning-700', dot: 'bg-warning-500' },
  active:         { label: 'Active',         color: 'bg-success-50 text-success-700', dot: 'bg-success-500' },
}

/**
 * Single source of truth for usage rights urgency, derived purely from
 * expiry_date and is_perpetual — never stored, always computed. Used
 * identically by the standalone /usage-rights page grouping, the deal
 * detail page's Usage Rights tab, and the dashboard's expiring-soon count,
 * so all three always agree. The 14-day "expiring soon" window matches the
 * same window used by the generate_daily_notifications() Postgres function.
 */
export function getUsageRightsUrgency(grant: { is_perpetual: boolean; expiry_date: string | null }): UsageRightsUrgency {
  if (grant.is_perpetual || !grant.expiry_date) return 'perpetual'
  const days = getDaysUntil(grant.expiry_date)
  if (days === null) return 'perpetual'
  if (days < 0) return 'expired'
  if (days <= 14) return 'expiring_soon'
  return 'active'
}

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh'
]

export interface CSVColumn<T> {
  key: keyof T | string
  label: string
  format?: (row: T) => string | number
}

/**
 * Converts rows into an RFC 4180 CSV string. Any field containing a comma,
 * double-quote, or newline is wrapped in quotes with internal quotes
 * doubled — without this, a brand name like `"Acme, Inc."` or a multi-line
 * note would silently corrupt the file when opened in Excel/Sheets.
 */
export function toCSV<T>(rows: T[], columns: CSVColumn<T>[]): string {
  function escapeCell(value: unknown): string {
    const str = value === null || value === undefined ? '' : String(value)
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const header = columns.map((c) => escapeCell(c.label)).join(',')
  const lines = rows.map((row) =>
    columns
      .map((c) => escapeCell(c.format ? c.format(row) : (row as any)[c.key]))
      .join(',')
  )
  return [header, ...lines].join('\r\n')
}

/**
 * Triggers a browser download of a CSV string via a temporary Blob + <a>
 * click — no server round-trip, no new dependency. Broadly compatible.
 */
export function downloadCSV(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Indian financial years run April 1 → March 31, not the calendar year.
 * Returns a label like "2025-26" for the FY containing the given date
 * (defaults to today).
 */
export function getCurrentFinancialYear(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = date.getMonth() // 0-indexed; 0 = Jan, 3 = Apr
  const startYear = month >= 3 ? year : year - 1
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`
}

/**
 * Returns the last `count` financial-year labels including the current
 * one, most recent first — e.g. ["2025-26", "2024-25", "2023-24", ...].
 * Generated unconditionally rather than queried from real data, so a
 * workspace with no records that old just shows an empty state for that
 * year — already a handled case, and this avoids an extra query.
 */
export function getAvailableFinancialYears(count = 6): string[] {
  const current = getCurrentFinancialYear()
  const currentStartYear = parseInt(current.split('-')[0], 10)
  return Array.from({ length: count }, (_, i) => {
    const startYear = currentStartYear - i
    return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`
  })
}

/**
 * Converts a financial-year label like "2025-26" into its actual date
 * range — April 1, 2025 → March 31, 2026. issued_date/due_date/received_date
 * are all plain `date` columns (no timezone component), so this is a safe
 * plain string date-range comparison with no timezone edge cases.
 */
export function getFinancialYearRange(label: string): { start: string; end: string } {
  const startYear = parseInt(label.split('-')[0], 10)
  const endYear = startYear + 1
  return {
    start: `${startYear}-04-01`,
    end: `${endYear}-03-31`,
  }
}
