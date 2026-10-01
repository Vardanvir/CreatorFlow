-- ============================================================================
-- CreatorFlow — Migration 003: Invoices & Payments
-- GST-ready invoicing with India-first defaults
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Invoices
-- ----------------------------------------------------------------------------
create table invoices (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  deal_id uuid references deals(id) on delete set null,
  created_by uuid references profiles(id) on delete set null,

  invoice_number text not null,
  status invoice_status not null default 'draft',

  -- Bill-to snapshot (captured at creation time so historical invoices don't
  -- change if brand contact details change later)
  bill_to_name text not null,
  bill_to_email text,
  bill_to_address text,
  bill_to_gst_number text,

  -- Bill-from snapshot (workspace details at time of issue)
  bill_from_name text not null,
  bill_from_address text,
  bill_from_pan text,
  bill_from_gst text,

  line_items jsonb not null default '[]'::jsonb,

  subtotal numeric(12,2) not null default 0,
  gst_applicable boolean not null default false,
  gst_rate numeric(5,2) not null default 18.00,
  cgst_amount numeric(12,2) not null default 0,
  sgst_amount numeric(12,2) not null default 0,
  igst_amount numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,

  currency text not null default 'INR',

  issued_date date not null default current_date,
  due_date date not null default (current_date + 7),
  paid_date date,

  payment_terms text default 'Due within 7 days of receipt',
  notes text,

  pdf_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (workspace_id, invoice_number)
);

create index idx_invoices_workspace on invoices(workspace_id);
create index idx_invoices_deal on invoices(deal_id);
create index idx_invoices_status on invoices(workspace_id, status);
create index idx_invoices_due_date on invoices(due_date) where status in ('sent');

create trigger trg_invoices_updated_at
  before update on invoices
  for each row execute function set_updated_at();

-- Recompute totals from line_items + gst settings whenever they change
create or replace function calculate_invoice_totals()
returns trigger as $$
declare
  computed_subtotal numeric(12,2) := 0;
  item jsonb;
begin
  for item in select * from jsonb_array_elements(new.line_items)
  loop
    computed_subtotal := computed_subtotal + coalesce((item->>'amount')::numeric, 0);
  end loop;

  new.subtotal := computed_subtotal;

  if new.gst_applicable then
    new.tax_amount := round(computed_subtotal * (new.gst_rate / 100), 2);
    -- Default to IGST split unless caller explicitly set CGST/SGST split.
    if new.cgst_amount = 0 and new.sgst_amount = 0 then
      new.igst_amount := new.tax_amount;
    else
      new.cgst_amount := round(new.tax_amount / 2, 2);
      new.sgst_amount := round(new.tax_amount / 2, 2);
      new.igst_amount := 0;
    end if;
  else
    new.tax_amount := 0;
    new.cgst_amount := 0;
    new.sgst_amount := 0;
    new.igst_amount := 0;
  end if;

  new.total_amount := new.subtotal + new.tax_amount;

  return new;
end;
$$ language plpgsql;

create trigger trg_invoices_calculate_totals
  before insert or update of line_items, gst_applicable, gst_rate, cgst_amount, sgst_amount on invoices
  for each row execute function calculate_invoice_totals();

-- Auto-generate invoice_number from the workspace sequence if not provided
create or replace function assign_invoice_number()
returns trigger as $$
declare
  next_seq integer;
  prefix text;
  yr text;
  mo text;
begin
  if new.invoice_number is not null and length(trim(new.invoice_number)) > 0 then
    return new;
  end if;

  update workspaces
    set invoice_number_seq = invoice_number_seq + 1
    where id = new.workspace_id
    returning invoice_number_seq, invoice_prefix into next_seq, prefix;

  yr := to_char(now(), 'YYYY');
  mo := to_char(now(), 'MM');

  new.invoice_number := prefix || '-' || yr || mo || '-' || lpad(next_seq::text, 4, '0');

  return new;
end;
$$ language plpgsql;

create trigger trg_invoices_assign_number
  before insert on invoices
  for each row execute function assign_invoice_number();

-- Flip status to overdue automatically when due_date passes (checked lazily
-- via the dashboard query / a scheduled function; this trigger handles the
-- common case of an update touching the row)
create or replace function check_invoice_overdue()
returns trigger as $$
begin
  if new.status = 'sent' and new.due_date < current_date then
    new.status := 'overdue';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_invoices_check_overdue
  before insert or update of due_date, status on invoices
  for each row execute function check_invoice_overdue();

-- ----------------------------------------------------------------------------
-- Payments
-- ----------------------------------------------------------------------------
create table payments (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  invoice_id uuid not null references invoices(id) on delete cascade,
  deal_id uuid references deals(id) on delete set null,
  recorded_by uuid references profiles(id) on delete set null,

  amount numeric(12,2) not null,
  currency text not null default 'INR',
  status payment_status not null default 'received',
  method payment_method not null default 'bank_transfer',

  transaction_id text,
  received_date date default current_date,
  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payments_workspace on payments(workspace_id);
create index idx_payments_invoice on payments(invoice_id);
create index idx_payments_deal on payments(deal_id);

create trigger trg_payments_updated_at
  before update on payments
  for each row execute function set_updated_at();

-- When a payment is recorded as received, mark the related invoice as paid
-- if the sum of received payments meets or exceeds the invoice total.
create or replace function sync_invoice_status_on_payment()
returns trigger as $$
declare
  total_received numeric(12,2);
  invoice_total numeric(12,2);
begin
  select coalesce(sum(amount), 0) into total_received
    from payments
    where invoice_id = coalesce(new.invoice_id, old.invoice_id)
      and status = 'received';

  select total_amount into invoice_total
    from invoices where id = coalesce(new.invoice_id, old.invoice_id);

  if total_received >= invoice_total and invoice_total > 0 then
    update invoices
      set status = 'paid', paid_date = coalesce(new.received_date, current_date)
      where id = coalesce(new.invoice_id, old.invoice_id);
  end if;

  return new;
end;
$$ language plpgsql;

create trigger trg_payments_sync_invoice
  after insert or update of amount, status on payments
  for each row execute function sync_invoice_status_on_payment();
