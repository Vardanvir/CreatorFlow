-- ============================================================================
-- CreatorFlow — Migration 002: Deals & Deliverables
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Deals
-- One brand collaboration. Owned by a workspace (so agencies share visibility
-- across their team), with an optional "owner_id" for which creator/staff
-- member the deal is primarily attributed to.
-- ----------------------------------------------------------------------------
create table deals (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  owner_id uuid references profiles(id) on delete set null,

  brand_name text not null,
  brand_contact_name text,
  brand_contact_email text,
  brand_contact_phone text,
  brand_logo_url text,

  title text not null,
  description text,
  status deal_status not null default 'lead',

  deal_value numeric(12,2) not null default 0,
  currency text not null default 'INR',

  platform text,
  campaign_name text,

  start_date date,
  end_date date,

  contract_url text,

  -- Usage rights summary (deal-level default; can be refined per-deliverable
  -- in the usage_rights table if needed)
  usage_rights_scope usage_rights_scope,
  usage_rights_duration_days integer,
  usage_rights_start_date date,
  usage_rights_expiry date,

  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_deals_workspace on deals(workspace_id);
create index idx_deals_status on deals(workspace_id, status);
create index idx_deals_owner on deals(owner_id);
create index idx_deals_usage_expiry on deals(usage_rights_expiry) where usage_rights_expiry is not null;

create trigger trg_deals_updated_at
  before update on deals
  for each row execute function set_updated_at();

-- Auto-calculate usage_rights_expiry whenever start_date + duration are set
create or replace function calculate_usage_rights_expiry()
returns trigger as $$
begin
  if new.usage_rights_start_date is not null and new.usage_rights_duration_days is not null then
    new.usage_rights_expiry := new.usage_rights_start_date + new.usage_rights_duration_days;
  else
    new.usage_rights_expiry := null;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_deals_usage_rights_expiry
  before insert or update of usage_rights_start_date, usage_rights_duration_days on deals
  for each row execute function calculate_usage_rights_expiry();

-- ----------------------------------------------------------------------------
-- Deliverables
-- The actual pieces of content/work owed within a deal.
-- ----------------------------------------------------------------------------
create table deliverables (
  id uuid primary key default uuid_generate_v4(),
  deal_id uuid not null references deals(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,

  title text not null,
  description text,
  type text not null default 'Other',
  platform text,

  status deliverable_status not null default 'pending',

  due_date date,
  submitted_at timestamptz,
  approved_at timestamptz,

  content_url text,
  notes text,

  sort_order integer not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_deliverables_deal on deliverables(deal_id);
create index idx_deliverables_workspace on deliverables(workspace_id);
create index idx_deliverables_status on deliverables(workspace_id, status);
create index idx_deliverables_due_date on deliverables(due_date) where due_date is not null and status not in ('approved');

create trigger trg_deliverables_updated_at
  before update on deliverables
  for each row execute function set_updated_at();

-- Keep workspace_id in sync with the parent deal automatically, and stamp
-- submitted_at / approved_at when status transitions happen.
create or replace function sync_deliverable_workspace_and_timestamps()
returns trigger as $$
begin
  if new.workspace_id is null then
    select workspace_id into new.workspace_id from deals where id = new.deal_id;
  end if;

  if new.status = 'submitted' and (old is null or old.status is distinct from 'submitted') then
    new.submitted_at := coalesce(new.submitted_at, now());
  end if;

  if new.status = 'approved' and (old is null or old.status is distinct from 'approved') then
    new.approved_at := coalesce(new.approved_at, now());
  end if;

  return new;
end;
$$ language plpgsql;

create trigger trg_deliverables_sync
  before insert or update of status on deliverables
  for each row execute function sync_deliverable_workspace_and_timestamps();
