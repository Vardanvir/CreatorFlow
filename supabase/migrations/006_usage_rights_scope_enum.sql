-- ============================================================================
-- CreatorFlow — Migration 006: Update usage_rights_scope enum
-- Old values: social_only, digital, broadcast, unlimited
-- New values matching product spec: organic, paid_ad, whitelisting, all_platforms
-- ============================================================================

-- Postgres doesn't allow removing enum values, so we swap the type entirely.
-- Step 1: add new type, Step 2: migrate column, Step 3: drop old type.

create type usage_rights_scope_new as enum (
  'organic',
  'paid_ad',
  'whitelisting',
  'all_platforms'
);

-- Migrate any existing rows (dev data only at this stage)
alter table usage_rights
  alter column scope drop default;

alter table usage_rights
  alter column scope type usage_rights_scope_new
  using (case scope::text
    when 'social_only'  then 'organic'
    when 'digital'      then 'organic'
    when 'broadcast'    then 'paid_ad'
    when 'unlimited'    then 'all_platforms'
    else 'organic'
  end)::usage_rights_scope_new;

-- Also migrate the deal-level summary column
alter table deals
  alter column usage_rights_scope type usage_rights_scope_new
  using (case usage_rights_scope::text
    when 'social_only'  then 'organic'
    when 'digital'      then 'organic'
    when 'broadcast'    then 'paid_ad'
    when 'unlimited'    then 'all_platforms'
    else null
  end)::usage_rights_scope_new;

alter table usage_rights
  alter column scope set default 'organic';

drop type usage_rights_scope;
alter type usage_rights_scope_new rename to usage_rights_scope;
