-- ============================================================================
-- CreatorFlow — Migration 004: Usage Rights & Notifications
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Usage Rights
-- While deals carry a simple usage-rights summary, this table allows
-- per-deliverable or multiple usage-rights grants per deal (e.g. a deal with
-- three deliverables, each licensed to the brand for a different duration).
-- ----------------------------------------------------------------------------
create table usage_rights (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  deliverable_id uuid references deliverables(id) on delete cascade,

  scope usage_rights_scope not null default 'social_only',
  description text,

  start_date date not null default current_date,
  duration_days integer not null default 90,
  expiry_date date,

  is_perpetual boolean not null default false,

  notified_expiring boolean not null default false,
  notified_expired boolean not null default false,

  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_usage_rights_workspace on usage_rights(workspace_id);
create index idx_usage_rights_deal on usage_rights(deal_id);
create index idx_usage_rights_expiry on usage_rights(expiry_date) where is_perpetual = false;

create trigger trg_usage_rights_updated_at
  before update on usage_rights
  for each row execute function set_updated_at();

create or replace function calculate_usage_rights_table_expiry()
returns trigger as $$
begin
  if new.is_perpetual then
    new.expiry_date := null;
  else
    new.expiry_date := new.start_date + new.duration_days;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_usage_rights_expiry
  before insert or update of start_date, duration_days, is_perpetual on usage_rights
  for each row execute function calculate_usage_rights_table_expiry();

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,

  type notification_type not null,
  title text not null,
  body text,

  -- Polymorphic reference to the related record, kept simple as separate
  -- nullable columns rather than a generic (type, id) pair, so foreign keys
  -- still work and joins stay simple.
  deal_id uuid references deals(id) on delete cascade,
  deliverable_id uuid references deliverables(id) on delete cascade,
  invoice_id uuid references invoices(id) on delete cascade,
  usage_rights_id uuid references usage_rights(id) on delete cascade,

  is_read boolean not null default false,
  read_at timestamptz,

  created_at timestamptz not null default now()
);

create index idx_notifications_workspace on notifications(workspace_id);
create index idx_notifications_user_unread on notifications(user_id, is_read) where is_read = false;
create index idx_notifications_created on notifications(created_at desc);

-- ----------------------------------------------------------------------------
-- Notification generator function.
-- Designed to be called on a schedule (e.g. via Supabase Cron / pg_cron,
-- once per day) to scan for things that need flagging. It is idempotent per
-- day: it checks for an existing unread notification of the same type for
-- the same record before creating a duplicate.
-- ----------------------------------------------------------------------------
create or replace function generate_daily_notifications()
returns void as $$
declare
  d record;
  dl record;
  inv record;
  ur record;
begin
  -- Deliverables due within 3 days
  for dl in
    select de.id, de.title, de.due_date, de.workspace_id, de.deal_id, deals.owner_id
    from deliverables de
    join deals on deals.id = de.deal_id
    where de.status not in ('approved')
      and de.due_date is not null
      and de.due_date between current_date and (current_date + 3)
  loop
    if not exists (
      select 1 from notifications
      where deliverable_id = dl.id and type = 'deliverable_due_soon'
        and created_at > now() - interval '24 hours'
    ) then
      insert into notifications (workspace_id, user_id, type, title, body, deliverable_id, deal_id)
      values (
        dl.workspace_id, dl.owner_id, 'deliverable_due_soon',
        'Deliverable due soon',
        '"' || dl.title || '" is due on ' || to_char(dl.due_date, 'DD Mon YYYY') || '.',
        dl.id, dl.deal_id
      );
    end if;
  end loop;

  -- Deliverables overdue
  for dl in
    select de.id, de.title, de.due_date, de.workspace_id, de.deal_id, deals.owner_id
    from deliverables de
    join deals on deals.id = de.deal_id
    where de.status not in ('approved')
      and de.due_date is not null
      and de.due_date < current_date
  loop
    if not exists (
      select 1 from notifications
      where deliverable_id = dl.id and type = 'deliverable_overdue'
        and created_at > now() - interval '24 hours'
    ) then
      insert into notifications (workspace_id, user_id, type, title, body, deliverable_id, deal_id)
      values (
        dl.workspace_id, dl.owner_id, 'deliverable_overdue',
        'Deliverable overdue',
        '"' || dl.title || '" was due on ' || to_char(dl.due_date, 'DD Mon YYYY') || ' and is still not approved.',
        dl.id, dl.deal_id
      );
    end if;
  end loop;

  -- Invoices overdue
  for inv in
    select id, invoice_number, due_date, workspace_id, deal_id, created_by
    from invoices
    where status = 'overdue'
  loop
    if not exists (
      select 1 from notifications
      where invoice_id = inv.id and type = 'invoice_overdue'
        and created_at > now() - interval '24 hours'
    ) then
      insert into notifications (workspace_id, user_id, type, title, body, invoice_id, deal_id)
      values (
        inv.workspace_id, inv.created_by, 'invoice_overdue',
        'Invoice overdue',
        'Invoice ' || inv.invoice_number || ' was due on ' || to_char(inv.due_date, 'DD Mon YYYY') || ' and has not been paid.',
        inv.id, inv.deal_id
      );
    end if;
  end loop;

  -- Usage rights expiring within 14 days
  for ur in
    select ur.id, ur.expiry_date, ur.workspace_id, ur.deal_id, deals.owner_id, deals.brand_name
    from usage_rights ur
    join deals on deals.id = ur.deal_id
    where ur.is_perpetual = false
      and ur.expiry_date is not null
      and ur.expiry_date between current_date and (current_date + 14)
      and ur.notified_expiring = false
  loop
    insert into notifications (workspace_id, user_id, type, title, body, usage_rights_id, deal_id)
    values (
      ur.workspace_id, ur.owner_id, 'usage_rights_expiring',
      'Usage rights expiring soon',
      ur.brand_name || '''s usage rights expire on ' || to_char(ur.expiry_date, 'DD Mon YYYY') || '. Follow up before they expire.',
      ur.id, ur.deal_id
    );
    update usage_rights set notified_expiring = true where id = ur.id;
  end loop;

  -- Usage rights expired
  for ur in
    select ur.id, ur.expiry_date, ur.workspace_id, ur.deal_id, deals.owner_id, deals.brand_name
    from usage_rights ur
    join deals on deals.id = ur.deal_id
    where ur.is_perpetual = false
      and ur.expiry_date is not null
      and ur.expiry_date < current_date
      and ur.notified_expired = false
  loop
    insert into notifications (workspace_id, user_id, type, title, body, usage_rights_id, deal_id)
    values (
      ur.workspace_id, ur.owner_id, 'usage_rights_expired',
      'Usage rights expired',
      ur.brand_name || '''s usage rights expired on ' || to_char(ur.expiry_date, 'DD Mon YYYY') || '. Check if they''re still using your content.',
      ur.id, ur.deal_id
    );
    update usage_rights set notified_expired = true where id = ur.id;
  end loop;
end;
$$ language plpgsql security definer set search_path = public;

-- Immediate notification when a payment is received
create or replace function notify_payment_received()
returns trigger as $$
declare
  inv_number text;
  deal_owner uuid;
begin
  if new.status = 'received' and (old is null or old.status is distinct from 'received') then
    select invoice_number into inv_number from invoices where id = new.invoice_id;
    select owner_id into deal_owner from deals where id = new.deal_id;

    insert into notifications (workspace_id, user_id, type, title, body, invoice_id, deal_id)
    values (
      new.workspace_id, deal_owner, 'payment_received',
      'Payment received',
      'Payment of ' || new.amount || ' ' || new.currency || ' received for invoice ' || coalesce(inv_number, ''),
      new.invoice_id, new.deal_id
    );
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_notify_payment_received
  after insert or update of status on payments
  for each row execute function notify_payment_received();
