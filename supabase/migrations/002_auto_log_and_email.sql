-- =====================================================================
-- Spendora AI — update 2: auto-logged recurring bills + email reminders
-- Run once in Supabase → SQL Editor (after 001_init.sql). Safe to re-run.
-- =====================================================================

-- A bill can add itself to your expenses on its due date.
alter table public.bill_reminders add column if not exists auto_log boolean not null default false;

-- Email me about bills (needs the server email setup described in README.md).
alter table public.profiles add column if not exists email_reminders boolean not null default false;

-- Prevents the same automatic expense from being created twice (e.g. app open on two devices).
alter table public.transactions add column if not exists source_key text check (source_key is null or char_length(source_key) <= 120);
create unique index if not exists transactions_source_key_uq on public.transactions (user_id, source_key) where source_key is not null;

grant select, insert, update, delete on all tables in schema public to authenticated;
