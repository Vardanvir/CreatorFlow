'use client'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Invoice } from '@/types'

interface InvoicePrintViewProps {
  invoice: Invoice & { deal?: any }
}

export function InvoicePrintView({ invoice }: InvoicePrintViewProps) {
  return (
    <div className="bg-white p-10 max-w-[800px] mx-auto font-sans text-sm text-gray-800 print:p-0">
      {/* Header */}
      <div className="flex justify-between items-start mb-10">
        <div>
          <div className="text-2xl font-bold text-gray-900">{invoice.bill_from_name}</div>
          {invoice.bill_from_address && <div className="text-gray-500 mt-1 text-xs">{invoice.bill_from_address}</div>}
          {invoice.bill_from_gst && <div className="text-gray-500 text-xs">GST: {invoice.bill_from_gst}</div>}
          {invoice.bill_from_pan && <div className="text-gray-500 text-xs">PAN: {invoice.bill_from_pan}</div>}
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-indigo-600">INVOICE</div>
          <div className="font-mono text-lg font-semibold text-gray-700 mt-1">{invoice.invoice_number}</div>
          <div className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
            invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
            invoice.status === 'sent' ? 'bg-blue-100 text-blue-700' :
            'bg-gray-100 text-gray-600'
          }`}>{invoice.status.toUpperCase()}</div>
        </div>
      </div>

      {/* Dates */}
      <div className="flex gap-8 mb-8 text-xs">
        <div><div className="text-gray-400 uppercase tracking-wide mb-0.5">Issue Date</div><div className="font-medium">{formatDate(invoice.issued_date)}</div></div>
        <div><div className="text-gray-400 uppercase tracking-wide mb-0.5">Due Date</div><div className="font-medium">{formatDate(invoice.due_date)}</div></div>
        {invoice.paid_date && <div><div className="text-gray-400 uppercase tracking-wide mb-0.5">Paid On</div><div className="font-medium text-green-700">{formatDate(invoice.paid_date)}</div></div>}
      </div>

      {/* Bill to */}
      <div className="mb-8 bg-gray-50 rounded-lg p-4">
        <div className="text-xs text-gray-400 uppercase tracking-wide mb-2">Bill To</div>
        <div className="font-semibold text-gray-900">{invoice.bill_to_name}</div>
        {invoice.bill_to_email && <div className="text-gray-600 text-xs mt-0.5">{invoice.bill_to_email}</div>}
        {invoice.bill_to_address && <div className="text-gray-600 text-xs mt-0.5">{invoice.bill_to_address}</div>}
        {invoice.bill_to_gst_number && <div className="text-gray-600 text-xs mt-0.5">GST: {invoice.bill_to_gst_number}</div>}
      </div>

      {/* Line items */}
      <table className="w-full mb-6 text-sm">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="text-left py-2 text-xs text-gray-400 uppercase tracking-wide">Description</th>
            <th className="text-right py-2 text-xs text-gray-400 uppercase tracking-wide w-16">Qty</th>
            <th className="text-right py-2 text-xs text-gray-400 uppercase tracking-wide w-24">Rate</th>
            <th className="text-right py-2 text-xs text-gray-400 uppercase tracking-wide w-28">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.line_items.map((li, i) => (
            <tr key={i} className="border-b border-gray-100">
              <td className="py-2.5 text-gray-800">{li.description}</td>
              <td className="py-2.5 text-right text-gray-600">{li.quantity}</td>
              <td className="py-2.5 text-right text-gray-600">{formatCurrency(li.rate, invoice.currency)}</td>
              <td className="py-2.5 text-right font-medium text-gray-900">{formatCurrency(li.amount, invoice.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-8">
        <div className="w-64 space-y-1.5">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>{formatCurrency(invoice.subtotal, invoice.currency)}</span>
          </div>
          {invoice.gst_applicable && invoice.igst_amount > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>IGST ({invoice.gst_rate}%)</span>
              <span>{formatCurrency(invoice.igst_amount, invoice.currency)}</span>
            </div>
          )}
          {invoice.gst_applicable && invoice.cgst_amount > 0 && (
            <>
              <div className="flex justify-between text-gray-600"><span>CGST ({invoice.gst_rate / 2}%)</span><span>{formatCurrency(invoice.cgst_amount, invoice.currency)}</span></div>
              <div className="flex justify-between text-gray-600"><span>SGST ({invoice.gst_rate / 2}%)</span><span>{formatCurrency(invoice.sgst_amount, invoice.currency)}</span></div>
            </>
          )}
          <div className="flex justify-between font-bold text-base text-gray-900 pt-2 border-t-2 border-gray-200">
            <span>Total</span>
            <span>{formatCurrency(invoice.total_amount, invoice.currency)}</span>
          </div>
        </div>
      </div>

      {/* Payment terms / notes */}
      {(invoice.payment_terms || invoice.notes) && (
        <div className="border-t border-gray-200 pt-6 space-y-3 text-xs text-gray-500">
          {invoice.payment_terms && <div><span className="font-semibold text-gray-700">Payment Terms: </span>{invoice.payment_terms}</div>}
          {invoice.notes && <div><span className="font-semibold text-gray-700">Notes: </span>{invoice.notes}</div>}
        </div>
      )}

      <div className="mt-10 pt-6 border-t border-gray-200 text-center text-xs text-gray-400">
        Generated by CreatorFlow · {invoice.bill_from_name}
      </div>
    </div>
  )
}
