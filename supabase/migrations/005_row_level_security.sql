-- ============================================================================
-- CreatorFlow — Migration 005: Row Level Security
-- Workspace-based isolation: a user can only read/write data that belongs to
-- a workspace they are a member of.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper: is the current user a member of the given workspace?
-- Marked stable + security definer so it can be reused cheaply inside RLS
-- policies without recursive RLS evaluation issues.
-- ----------------------------------------------------------------------------
create or replace function is_workspace_member(check_workspace_id uuid)
returns boolean as $$
  select exists (
    select 1 from workspace_members
    where workspace_id = check_workspace_id
      and user_id = auth.uid()
  );
$$ language sql stable security definer set search_path = public;

create or replace function workspace_role_at_least(check_workspace_id uuid, min_role workspace_role)
returns boolean as $$
  select exists (
    select 1 from workspace_members
    where workspace_id = check_workspace_id
      and user_id = auth.uid()
      and (
        (min_role = 'member') or
        (min_role = 'admin' and role in ('admin','owner')) or
        (min_role = 'owner' and role = 'owner')
      )
  );
$$ language sql stable security definer set search_path = public;

-- ----------------------------------------------------------------------------
-- Enable RLS everywhere
-- ----------------------------------------------------------------------------
alter table workspaces enable row level security;
alter table profiles enable row level security;
alter table workspace_members enable row level security;
alter table deals enable row level security;
alter table deliverables enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;
alter table usage_rights enable row level security;
alter table notifications enable row level security;

-- ----------------------------------------------------------------------------
-- profiles: a user can read/update only their own profile. Members of a
-- shared workspace can also see basic profile info of fellow members
-- (needed to show "assigned to" names in an agency view).
-- ----------------------------------------------------------------------------
create policy "profiles_select_own_or_workspace_peers"
  on profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from workspace_members wm1
      join workspace_members wm2 on wm1.workspace_id = wm2.workspace_id
      where wm1.user_id = auth.uid() and wm2.user_id = profiles.id
    )
  );

create policy "profiles_update_own"
  on profiles for update
  using (id = auth.uid());

create policy "profiles_insert_own"
  on profiles for insert
  with check (id = auth.uid());

-- ----------------------------------------------------------------------------
-- workspaces: members can read; only owners/admins can update workspace
-- settings (billing identity, payment details, etc).
-- ----------------------------------------------------------------------------
create policy "workspaces_select_member"
  on workspaces for select
  using (is_workspace_member(id));

create policy "workspaces_update_admin"
  on workspaces for update
  using (workspace_role_at_least(id, 'admin'));

create policy "workspaces_insert_authenticated"
  on workspaces for insert
  with check (auth.uid() is not null);

-- ----------------------------------------------------------------------------
-- workspace_members: members can see who else is in their workspace.
-- Only owners/admins can add or remove members.
-- ----------------------------------------------------------------------------
create policy "workspace_members_select_peer"
  on workspace_members for select
  using (is_workspace_member(workspace_id));

create policy "workspace_members_insert_admin"
  on workspace_members for insert
  with check (
    -- allow the very first member (workspace creation) or an existing admin
    not exists (select 1 from workspace_members wm where wm.workspace_id = workspace_members.workspace_id)
    or workspace_role_at_least(workspace_id, 'admin')
  );

create policy "workspace_members_update_admin"
  on workspace_members for update
  using (workspace_role_at_least(workspace_id, 'admin'));

create policy "workspace_members_delete_admin"
  on workspace_members for delete
  using (workspace_role_at_least(workspace_id, 'admin') or user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- deals
-- ----------------------------------------------------------------------------
create policy "deals_select_member"
  on deals for select
  using (is_workspace_member(workspace_id));

create policy "deals_insert_member"
  on deals for insert
  with check (is_workspace_member(workspace_id));

create policy "deals_update_member"
  on deals for update
  using (is_workspace_member(workspace_id));

create policy "deals_delete_admin"
  on deals for delete
  using (workspace_role_at_least(workspace_id, 'admin'));

-- ----------------------------------------------------------------------------
-- deliverables
-- ----------------------------------------------------------------------------
create policy "deliverables_select_member"
  on deliverables for select
  using (is_workspace_member(workspace_id));

create policy "deliverables_insert_member"
  on deliverables for insert
  with check (is_workspace_member(workspace_id));

create policy "deliverables_update_member"
  on deliverables for update
  using (is_workspace_member(workspace_id));

create policy "deliverables_delete_member"
  on deliverables for delete
  using (is_workspace_member(workspace_id));

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
create policy "invoices_select_member"
  on invoices for select
  using (is_workspace_member(workspace_id));

create policy "invoices_insert_member"
  on invoices for insert
  with check (is_workspace_member(workspace_id));

create policy "invoices_update_member"
  on invoices for update
  using (is_workspace_member(workspace_id));

create policy "invoices_delete_admin"
  on invoices for delete
  using (workspace_role_at_least(workspace_id, 'admin'));

-- ----------------------------------------------------------------------------
-- payments
-- ----------------------------------------------------------------------------
create policy "payments_select_member"
  on payments for select
  using (is_workspace_member(workspace_id));

create policy "payments_insert_member"
  on payments for insert
  with check (is_workspace_member(workspace_id));

create policy "payments_update_member"
  on payments for update
  using (is_workspace_member(workspace_id));

create policy "payments_delete_admin"
  on payments for delete
  using (workspace_role_at_least(workspace_id, 'admin'));

-- ----------------------------------------------------------------------------
-- usage_rights
-- ----------------------------------------------------------------------------
create policy "usage_rights_select_member"
  on usage_rights for select
  using (is_workspace_member(workspace_id));

create policy "usage_rights_insert_member"
  on usage_rights for insert
  with check (is_workspace_member(workspace_id));

create policy "usage_rights_update_member"
  on usage_rights for update
  using (is_workspace_member(workspace_id));

create policy "usage_rights_delete_member"
  on usage_rights for delete
  using (is_workspace_member(workspace_id));

-- ----------------------------------------------------------------------------
-- notifications: a user sees notifications addressed to them, or unassigned
-- notifications within their workspace (e.g. agency-wide alerts).
-- ----------------------------------------------------------------------------
create policy "notifications_select_own_or_workspace"
  on notifications for select
  using (
    is_workspace_member(workspace_id)
    and (user_id = auth.uid() or user_id is null)
  );

create policy "notifications_update_own"
  on notifications for update
  using (user_id = auth.uid() or user_id is null);

create policy "notifications_insert_system"
  on notifications for insert
  with check (is_workspace_member(workspace_id));
