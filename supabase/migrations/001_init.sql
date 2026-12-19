-- Pocketwise initial schema (idempotent)
-- All money is stored as bigint in paise. RLS is enabled and forced on every table.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Trigger functions: updated_at + immutable user_id
-- ---------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_user_id_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed after creation';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(trim(name)) between 1 and 40),
  icon text not null check (icon in (
    'GasPump', 'Coffee', 'ShoppingBag', 'ShoppingCart', 'Receipt',
    'AirplaneTilt', 'Heart', 'Money', 'PiggyBank', 'House', 'Tag'
  )),
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  type text not null check (type in ('expense', 'income')),
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000000),
  category_id uuid not null references public.categories(id) on delete restrict,
  note text not null default '' check (char_length(note) <= 200),
  date timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  income_amount_paise bigint not null check (income_amount_paise >= 0 and income_amount_paise <= 100000000000),
  income_source text not null check (income_source in ('auto', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);

create table if not exists public.plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  plan_id uuid not null references public.monthly_plans(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  type text not null check (type in ('savings', 'fixed', 'spending')),
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000000),
  daily_limit_paise bigint null check (daily_limit_paise is null or (daily_limit_paise > 0 and daily_limit_paise <= 100000000000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  target_amount_paise bigint not null check (target_amount_paise > 0 and target_amount_paise <= 100000000000),
  start_date date not null,
  target_date date null,
  status text not null check (status in ('active', 'achieved', 'paused')),
  icon_key text not null check (icon_key in (
    'DeviceMobile', 'AirplaneTilt', 'House', 'Car',
    'GraduationCap', 'Heart', 'PiggyBank', 'Target'
  )),
  priority integer not null default 1 check (priority >= 1 and priority <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  date timestamptz not null,
  amount_paise bigint not null check (amount_paise > 0 and amount_paise <= 100000000000),
  source text not null check (source in ('daily_surplus', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  text_size_px integer not null default 16 check (text_size_px between 16 and 20),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  overspend_popup_enabled boolean not null default true,
  overspend_intensity text not null default 'full' check (overspend_intensity in ('full', 'gentle')),
  overspend_reduces_savings boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_transactions_user_date on public.transactions (user_id, date desc);
create index if not exists idx_transactions_user_category on public.transactions (user_id, category_id);
create index if not exists idx_plan_items_user_category on public.plan_items (user_id, category_id);
create index if not exists idx_goal_contributions_user_date on public.goal_contributions (user_id, date desc);

-- ---------------------------------------------------------------------------
-- 4. Triggers, Privileges, and Forced RLS on EVERY table
-- ---------------------------------------------------------------------------
do $$
declare
  tbl text;
  tables text[] := array[
    'categories',
    'transactions',
    'monthly_plans',
    'plan_items',
    'goals',
    'goal_contributions',
    'user_settings'
  ];
begin
  foreach tbl in array tables loop
    -- Triggers
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.handle_updated_at()',
      tbl, tbl
    );

    execute format('drop trigger if exists trg_%I_immutable_user on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_immutable_user before update on public.%I for each row execute function public.prevent_user_id_change()',
      tbl, tbl
    );

    -- Enable & Force RLS
    execute format('alter table public.%I enable row level security', tbl);
    execute format('alter table public.%I force row level security', tbl);

    -- Privileges: revoke from anon/public, grant only to authenticated
    execute format('revoke all on table public.%I from anon, public', tbl);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', tbl);

    -- Separate RLS policies for select, insert, update, delete
    execute format('drop policy if exists %I_select_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_select_own on public.%I for select to authenticated using (auth.uid() = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_insert_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_insert_own on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_update_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_update_own on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_delete_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_delete_own on public.%I for delete to authenticated using (auth.uid() = user_id)',
      tbl, tbl
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Verification check: list any public table with RLS disabled
-- ---------------------------------------------------------------------------
select
  n.nspname as schema_name,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and (not c.relrowsecurity or not c.relforcerowsecurity);
