-- =====================================================================
-- Spendora AI — database setup (run once in Supabase → SQL Editor)
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE / DROP POLICY IF EXISTS.
-- =====================================================================

-- ---------- helper: keep updated_at fresh ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  display_name       text not null default '' check (char_length(display_name) <= 60),
  currency           text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  monthly_budget     numeric(12,2) check (monthly_budget is null or monthly_budget >= 0),
  theme              text not null default 'dark' check (theme in ('dark','light')),
  notification_prefs jsonb not null default '{"bills": true, "budgets": true}'::jsonb,
  ai_data_sharing    boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ---------- categories ----------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  icon       text not null default 'tag',
  color      text not null default '#9567FF',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists categories_user_name_uq on public.categories (user_id, lower(name));

-- ---------- transactions ----------
create table if not exists public.transactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  category_id      uuid references public.categories(id) on delete set null,
  type             text not null check (type in ('income','expense')),
  amount           numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  description      text not null check (char_length(btrim(description)) between 1 and 120),
  transaction_date date not null default current_date,
  payment_method   text not null default 'UPI'
                   check (payment_method in ('Cash','UPI','Card','Net Banking','Wallet','Other')),
  notes            text check (notes is null or char_length(notes) <= 500),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, transaction_date desc);
create index if not exists transactions_user_cat_idx  on public.transactions (user_id, category_id);

-- ---------- budgets ----------
create table if not exists public.budgets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 60),
  period          text not null check (period in ('weekly','monthly','custom')),
  category_id     uuid references public.categories(id) on delete cascade, -- null = overall budget
  amount          numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  start_date      date,
  end_date        date,
  alert_threshold integer not null default 80 check (alert_threshold between 50 and 100),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint custom_budget_dates check (
    period <> 'custom' or (start_date is not null and end_date is not null and end_date >= start_date)
  )
);
create index if not exists budgets_user_idx on public.budgets (user_id);

-- ---------- savings goals ----------
create table if not exists public.savings_goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  title          text not null check (char_length(btrim(title)) between 1 and 80),
  description    text check (description is null or char_length(description) <= 300),
  target_amount  numeric(12,2) not null check (target_amount > 0 and target_amount <= 1000000000),
  current_amount numeric(12,2) not null default 0 check (current_amount >= 0),
  target_date    date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists goals_user_idx on public.savings_goals (user_id);

create table if not exists public.savings_contributions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  goal_id        uuid not null references public.savings_goals(id) on delete cascade,
  amount         numeric(12,2) not null check (amount <> 0 and abs(amount) <= 1000000000), -- negative = withdrawal
  contributed_on date not null default current_date,
  note           text check (note is null or char_length(note) <= 200),
  created_at     timestamptz not null default now()
);
create index if not exists contrib_goal_idx on public.savings_contributions (user_id, goal_id);

-- ---------- bill reminders ----------
create table if not exists public.bill_reminders (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 80),
  kind         text not null default 'other'
               check (kind in ('hostel','rent','mess','recharge','internet','subscription','electricity','other')),
  amount       numeric(12,2) not null check (amount > 0 and amount <= 1000000000),
  due_date     date not null,
  frequency    text not null default 'once' check (frequency in ('once','weekly','monthly','quarterly','yearly')),
  status       text not null default 'pending' check (status in ('pending','paid')),
  notes        text check (notes is null or char_length(notes) <= 300),
  last_paid_on date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists bills_user_status_due_idx on public.bill_reminders (user_id, status, due_date);

-- ---------- notifications (in-app only) ----------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  type       text not null default 'info' check (type in ('info','bill','budget','goal')),
  title      text not null check (char_length(title) <= 120),
  body       text check (body is null or char_length(body) <= 400),
  link       text,
  dedupe_key text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index if not exists notif_user_idx on public.notifications (user_id, created_at desc);

-- ---------- chat history ----------
create table if not exists public.chat_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('user','assistant')),
  content    text not null check (char_length(content) <= 8000),
  meta       jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_user_idx on public.chat_history (user_id, created_at);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','transactions','budgets','savings_goals','bill_reminders'] loop
    execute format('drop trigger if exists %I_updated_at on public.%I', t, t);
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------- integrity: referenced rows must belong to the same user ----------
create or replace function public.enforce_category_owner()
returns trigger language plpgsql as $$
begin
  if new.category_id is not null then
    if not exists (select 1 from public.categories c where c.id = new.category_id and c.user_id = new.user_id) then
      raise exception 'Category does not belong to this user';
    end if;
  end if;
  return new;
end $$;

create or replace function public.enforce_goal_owner()
returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.savings_goals g where g.id = new.goal_id and g.user_id = new.user_id) then
    raise exception 'Goal does not belong to this user';
  end if;
  return new;
end $$;

drop trigger if exists transactions_owner on public.transactions;
create trigger transactions_owner before insert or update on public.transactions
  for each row execute function public.enforce_category_owner();
drop trigger if exists budgets_owner on public.budgets;
create trigger budgets_owner before insert or update on public.budgets
  for each row execute function public.enforce_category_owner();
drop trigger if exists contributions_owner on public.savings_contributions;
create trigger contributions_owner before insert or update on public.savings_contributions
  for each row execute function public.enforce_goal_owner();

-- ---------- goal current_amount = sum of its contributions ----------
create or replace function public.refresh_goal_amount()
returns trigger language plpgsql security definer set search_path = public as $$
declare gid uuid; total numeric;
begin
  gid := coalesce(new.goal_id, old.goal_id);
  select coalesce(sum(amount), 0) into total from public.savings_contributions where goal_id = gid;
  if total < 0 then
    raise exception 'A goal cannot go below zero';
  end if;
  update public.savings_goals set current_amount = total where id = gid;
  return null;
end $$;

drop trigger if exists contributions_refresh on public.savings_contributions;
create trigger contributions_refresh after insert or update or delete on public.savings_contributions
  for each row execute function public.refresh_goal_amount();

-- ---------- default categories + profile for every new user ----------
create or replace function public.seed_categories_for(uid uuid)
returns void language sql security definer set search_path = public as $$
  insert into public.categories (user_id, name, icon, color, is_default) values
    (uid,'Food','utensils','#FF8A5B',true),
    (uid,'Travel','bus','#548CFF',true),
    (uid,'Education','graduation-cap','#9567FF',true),
    (uid,'Shopping','shopping-bag','#F472B6',true),
    (uid,'Entertainment','clapperboard','#50D9E8',true),
    (uid,'Bills','receipt','#FBBF24',true),
    (uid,'Hostel','home','#34D399',true),
    (uid,'Health','heart-pulse','#F87171',true),
    (uid,'Subscriptions','repeat','#A78BFA',true),
    (uid,'Other','tag','#94A3B8',true)
  on conflict do nothing;
$$;
revoke all on function public.seed_categories_for(uuid) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(coalesce(new.email,''), '@', 1)), 60))
  on conflict (id) do nothing;
  perform public.seed_categories_for(new.id);
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Called by the app on sign-in so accounts created before this migration still get set up.
create or replace function public.ensure_user_setup()
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  insert into public.profiles (id) values (uid) on conflict (id) do nothing;
  if not exists (select 1 from public.categories where user_id = uid) then
    perform public.seed_categories_for(uid);
  end if;
end $$;
revoke all on function public.ensure_user_setup() from public, anon;
grant execute on function public.ensure_user_setup() to authenticated;

-- ---------- Row Level Security ----------
alter table public.profiles              enable row level security;
alter table public.categories            enable row level security;
alter table public.transactions          enable row level security;
alter table public.budgets               enable row level security;
alter table public.savings_goals         enable row level security;
alter table public.savings_contributions enable row level security;
alter table public.bill_reminders        enable row level security;
alter table public.notifications         enable row level security;
alter table public.chat_history          enable row level security;

-- profiles: id is the user id
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles_delete_own" on public.profiles for delete to authenticated using (id = (select auth.uid()));

-- every other table: user_id is the user id
do $$
declare t text;
begin
  foreach t in array array['categories','transactions','budgets','savings_goals','savings_contributions','bill_reminders','notifications','chat_history'] loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s', t);
    execute format('create policy "%1$s_select_own" on public.%1$s for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_update_own" on public.%1$s for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Anonymous (signed-out) visitors get nothing.
revoke all on all tables in schema public from anon;

-- Let signed-in users reach their tables (Row Level Security still limits each user to their own rows).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.ensure_user_setup() to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
