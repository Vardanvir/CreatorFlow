-- ============================================================================
-- CreatorFlow — Migration 008: invoice_paid notifications
-- Phase 8. The notification_type enum has included 'invoice_paid' since
-- migration 001, but nothing has ever generated one — this closes that gap.
-- 'deal_status_changed' remains intentionally unimplemented (Phase 8 scope
-- decision: skip it, leave the enum value unused, no trigger added).
-- ============================================================================

-- Fires whenever an invoice's status transitions to 'paid', regardless of
-- how it got there — via the partial-payments sync trigger reaching full
-- payment, or via a manual status change in the UI. This is intentionally
-- separate from notify_payment_received() (migration 004): a payment being
-- received and an invoice becoming fully paid are related but distinct
-- facts, and an invoice can reach 'paid' without any payment row existing
-- at all (a manual status override), so payment_received alone would miss
-- that case.
create or replace function notify_invoice_paid()
returns trigger as $$
begin
  if new.status = 'paid' and (old is null or old.status is distinct from 'paid') then
    insert into notifications (workspace_id, user_id, type, title, body, invoice_id, deal_id)
    values (
      new.workspace_id,
      new.created_by,
      'invoice_paid',
      'Invoice paid',
      'Invoice ' || new.invoice_number || ' (' || new.total_amount || ' ' || new.currency || ') is now fully paid.',
      new.id,
      new.deal_id
    );
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_notify_invoice_paid
  after update of status on invoices
  for each row execute function notify_invoice_paid();
