-- ============================================================================
-- CreatorFlow — Migration 007: Partial payments support
-- Adds 'partially_paid' to invoice_status and updates the payment sync
-- trigger so invoices correctly reflect partial vs full payment.
-- ============================================================================

-- Postgres enums can't have a value inserted at an arbitrary position in one
-- statement alongside other ALTERs, so we add it standalone first.
alter type invoice_status add value if not exists 'partially_paid' after 'sent';

-- Replace the sync function: now distinguishes partial vs full payment, and
-- correctly handles deletions/decreases (e.g. a payment edited down or removed)
-- by recalculating from scratch every time rather than only handling the
-- "fully paid" case.
create or replace function sync_invoice_status_on_payment()
returns trigger as $$
declare
  total_received numeric(12,2);
  invoice_total numeric(12,2);
  invoice_current_status invoice_status;
  target_invoice_id uuid;
begin
  target_invoice_id := coalesce(new.invoice_id, old.invoice_id);

  select coalesce(sum(amount), 0) into total_received
    from payments
    where invoice_id = target_invoice_id
      and status = 'received';

  select total_amount, status into invoice_total, invoice_current_status
    from invoices where id = target_invoice_id;

  -- Don't touch draft or cancelled invoices automatically — those are
  -- deliberate states the user controls directly.
  if invoice_current_status in ('draft', 'cancelled') then
    return coalesce(new, old);
  end if;

  if invoice_total > 0 and total_received >= invoice_total then
    update invoices
      set status = 'paid', paid_date = coalesce(new.received_date, current_date)
      where id = target_invoice_id;
  elsif total_received > 0 and total_received < invoice_total then
    update invoices
      set status = 'partially_paid'
      where id = target_invoice_id;
  elsif total_received = 0 and invoice_current_status in ('paid', 'partially_paid') then
    -- All payments were removed/zeroed — revert to sent (or overdue, handled
    -- by the existing check_invoice_overdue trigger on next due_date check).
    update invoices
      set status = 'sent', paid_date = null
      where id = target_invoice_id;
  end if;

  return coalesce(new, old);
end;
$$ language plpgsql;

-- Re-create trigger to also fire on delete, since removing a payment can
-- change an invoice from paid/partially_paid back to sent.
drop trigger if exists trg_payments_sync_invoice on payments;
create trigger trg_payments_sync_invoice
  after insert or delete or update of amount, status on payments
  for each row execute function sync_invoice_status_on_payment();
