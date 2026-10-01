-- ============================================================================
-- CreatorFlow — Migration 001: Core Schema
-- Workspaces, Profiles, Workspace Members, shared enum types
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Extensions
-- ----------------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enum types
-- ----------------------------------------------------------------------------
create type workspace_type as enum ('creator', 'agency');
create type workspace_role as enum ('owner', 'admin', 'member');

-- Pipeline order matters: lower index = earlier stage. Used for kanban
-- column ordering and "is this deal still open" checks elsewhere.
-- NOTE: 'cancelled' is appended last so it doesn't disrupt natural ordering;
-- it's treated as a terminal/exception state, not a pipeline step.
create type deal_status as enum (
  'lead',
  'negotiating',
  'contract_sent',
  'signed',
  'content_in_progress',
  'submitted',
  'posted',
  'invoice_sent',
  'paid',
  'cancelled'
);
create type deliverable_status as enum ('pending', 'in_progress', 'submitted', 'approved', 'revision');
create type invoice_status as enum ('draft', 'sent', 'paid', 'overdue', 'cancelled');
create type payment_status as enum ('pending', 'processing', 'received', 'failed');
create type payment_method as enum ('upi', 'bank_transfer', 'razorpay', 'paypal', 'wise', 'cash', 'other');
create type usage_rights_scope as enum ('social_only', 'digital', 'broadcast', 'unlimited');
create type notification_type as enum (
  'deliverable_due_soon',
  'deliverable_overdue',
  'invoice_overdue',
  'invoice_paid',
  'usage_rights_expiring',
  'usage_rights_expired',
  'payment_received',
  'deal_status_changed'
);

-- ----------------------------------------------------------------------------
-- Workspaces
-- A workspace is the billing/data boundary. A solo creator gets a workspace
-- with exactly one member (themselves, as owner). An agency is a workspace
-- with multiple members managing creators on behalf of the agency.
-- ----------------------------------------------------------------------------
create table workspaces (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  type workspace_type not null default 'creator',
  slug text unique,

  -- Branding / invoicing identity
  logo_url text,

  -- Indian business / tax details (used on invoices)
  legal_name text,
  pan_number text,
  gst_number text,
  gst_registered boolean not null default false,

  -- Default billing address (can be overridden per invoice)
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  pincode text,
  country text not null default 'India',

  -- Payment collection details
  upi_id text,
  bank_account_name text,
  bank_account_number text,
  bank_ifsc text,
  bank_name text,

  -- Invoice numbering sequence, scoped per workspace
  invoice_number_seq integer not null default 0,
  invoice_prefix text not null default 'INV',

  default_currency text not null default 'INR',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_workspaces_slug on workspaces(slug);

-- ----------------------------------------------------------------------------
-- Profiles
-- One row per authenticated user (1:1 with auth.users). A profile can belong
-- to multiple workspaces (e.g. an agency staff member, or a creator who also
-- collaborates inside an agency workspace).
-- ----------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  creator_handle text,
  phone text,

  -- Personal tax / payment details (used when an individual creator invoices
  -- directly, distinct from workspace-level details which an agency might own)
  pan_number text,
  gst_number text,
  bank_account_name text,
  bank_account_number text,
  bank_ifsc text,
  bank_name text,
  upi_id text,

  address_line1 text,
  address_line2 text,
  city text,
  state text,
  pincode text,

  active_workspace_id uuid,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Workspace members
-- Links a profile to a workspace with a role.
-- ----------------------------------------------------------------------------
create table workspace_members (
  id uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role workspace_role not null default 'member',
  invited_email text,
  invited_at timestamptz,
  joined_at timestamptz default now(),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index idx_workspace_members_workspace on workspace_members(workspace_id);
create index idx_workspace_members_user on workspace_members(user_id);

-- Now that workspace_members exists, point active_workspace_id at it.
alter table profiles
  add constraint fk_profiles_active_workspace
  foreign key (active_workspace_id) references workspaces(id) on delete set null;

-- ----------------------------------------------------------------------------
-- updated_at trigger helper, reused by every table below
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_workspaces_updated_at
  before update on workspaces
  for each row execute function set_updated_at();

create trigger trg_profiles_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- Auto-create a profile + personal workspace whenever a new auth user signs up
-- ----------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger as $$
declare
  new_workspace_id uuid;
  derived_name text;
begin
  derived_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    split_part(new.email, '@', 1)
  );

  insert into profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    derived_name,
    new.raw_user_meta_data->>'avatar_url'
  );

  insert into workspaces (name, type)
  values (derived_name || '''s Workspace', 'creator')
  returning id into new_workspace_id;

  insert into workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, new.id, 'owner');

  update profiles set active_workspace_id = new_workspace_id where id = new.id;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
