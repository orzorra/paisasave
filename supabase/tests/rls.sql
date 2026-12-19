-- RLS isolation verification test script for Pocketwise
-- Run inside a transaction (ROLLED BACK at the end) against a Supabase Postgres instance.

begin;

-- Create two test users in auth.users
insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'user_a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'user_b@example.com')
on conflict (id) do nothing;

-- Seed a category and transaction as User A
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

insert into public.categories (id, user_id, name, icon, is_custom)
values ('aaaa1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Food', 'Coffee', false);

insert into public.transactions (id, user_id, type, amount_paise, category_id, note, date)
values ('bbbb1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'expense', 25000, 'aaaa1111-1111-4111-8111-111111111111', 'Coffee', now());

insert into public.goals (id, user_id, name, target_amount_paise, start_date, status, icon_key, priority)
values ('cccc1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Phone', 8000000, current_date, 'active', 'DeviceMobile', 1);

-- Switch to User B and verify zero visibility and zero mutation rights
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);

do $$
declare
  cnt int;
begin
  select count(*) into cnt from public.transactions;
  if cnt <> 0 then
    raise exception 'RLS failure: User B saw % rows in transactions', cnt;
  end if;

  select count(*) into cnt from public.categories;
  if cnt <> 0 then
    raise exception 'RLS failure: User B saw % rows in categories', cnt;
  end if;

  select count(*) into cnt from public.goals;
  if cnt <> 0 then
    raise exception 'RLS failure: User B saw % rows in goals', cnt;
  end if;

  -- Attempt cross-tenant update
  update public.transactions set amount_paise = 1 where id = 'bbbb1111-1111-4111-8111-111111111111';
  if found then
    raise exception 'RLS failure: User B updated User A transaction';
  end if;

  -- Attempt cross-tenant delete
  delete from public.transactions where id = 'bbbb1111-1111-4111-8111-111111111111';
  if found then
    raise exception 'RLS failure: User B deleted User A transaction';
  end if;

  -- Attempt forged insert with User A user_id
  begin
    insert into public.transactions (id, user_id, type, amount_paise, category_id, note, date)
    values ('dddd1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'expense', 1000, 'aaaa1111-1111-4111-8111-111111111111', 'Spoof', now());
    raise exception 'RLS failure: User B inserted row for User A';
  exception when insufficient_privilege then
    null; -- expected
  end;
end;
$$;

-- Switch to anon and verify anon cannot read anything
set local role anon;
do $$
begin
  begin
    perform 1 from public.transactions limit 1;
    raise exception 'RLS failure: anon could query transactions';
  exception when insufficient_privilege then
    null; -- expected
  end;
end;
$$;

rollback;
