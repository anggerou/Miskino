-- Miskino Personal Finance Tracker — Supabase Cloud Schema
-- All monetary amounts are stored as BIGINT integers in Indonesian Rupiah (no floats).

create table if not exists public.categories (
  id text primary key,
  name text not null,
  icon text not null,
  type text not null check (type in ('expense', 'income')),
  page smallint not null default 1 check (page in (1, 2)),
  sort_order integer not null default 0,
  is_custom boolean not null default false,
  archived boolean not null default false
);

create table if not exists public.people (
  id text primary key,
  name text not null,
  initials text not null,
  is_me boolean not null default false,
  last_used_at bigint not null default 0
);

create table if not exists public.receipt_images (
  id text primary key,
  storage_path text,
  data_url text,
  mime_type text not null default 'image/jpeg',
  width integer not null default 0,
  height integer not null default 0,
  size_bytes integer not null default 0,
  created_at bigint not null
);

create table if not exists public.transactions (
  id text primary key,
  amount bigint not null check (amount >= 0),
  type text not null check (type in ('expense', 'income')),
  category_id text not null references public.categories(id),
  merchant text,
  note text not null default '',
  date text not null,
  time text not null default '00:00',
  source text not null check (source in ('tap', 'voice', 'scan', 'split')),
  receipt_image_id text references public.receipt_images(id) on delete set null,
  split_bill_id text,
  is_split_share boolean not null default false,
  original_bill_total bigint,
  line_items jsonb,
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists idx_transactions_date on public.transactions(date desc);
create index if not exists idx_transactions_type on public.transactions(type);
create index if not exists idx_transactions_category on public.transactions(category_id);

create table if not exists public.budgets (
  id text primary key,
  category_id text not null references public.categories(id),
  month text not null,
  limit_amount bigint not null check (limit_amount >= 0),
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists idx_budgets_month on public.budgets(month);

create table if not exists public.split_bills (
  id text primary key,
  merchant text not null default '',
  date text not null,
  receipt_image_id text references public.receipt_images(id) on delete set null,
  participant_ids jsonb not null default '[]'::jsonb,
  items jsonb not null default '[]'::jsonb,
  assignments jsonb not null default '[]'::jsonb,
  tax_amount bigint not null default 0,
  service_amount bigint not null default 0,
  discount_amount bigint not null default 0,
  delivery_amount bigint not null default 0,
  fee_split_mode text not null default 'proportional' check (fee_split_mode in ('proportional', 'equal')),
  round_to_100 boolean not null default true,
  shares jsonb not null default '[]'::jsonb,
  paid_by_person_id text not null,
  record_mode text not null default 'my_share' check (record_mode in ('my_share', 'full_amount', 'manual')),
  manual_included_person_ids jsonb not null default '[]'::jsonb,
  track_debts boolean not null default true,
  recorded_transaction_id text references public.transactions(id) on delete set null,
  created_at bigint not null
);

-- Receivables and payables live strictly outside transactions so they never affect spending stats.
create table if not exists public.debts (
  id text primary key,
  split_bill_id text not null references public.split_bills(id) on delete cascade,
  person_id text not null references public.people(id),
  direction text not null check (direction in ('owed_to_me', 'i_owe')),
  amount bigint not null check (amount > 0),
  merchant text not null default '',
  date text not null,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at bigint,
  created_at bigint not null
);

create index if not exists idx_debts_status on public.debts(status);
create index if not exists idx_debts_direction on public.debts(direction);

create table if not exists public.app_settings (
  id text primary key default 'default',
  user_name text not null default '',
  user_email text not null default '',
  currency text not null default 'IDR',
  starting_balance bigint not null default 0,
  onboarding_completed boolean not null default false,
  dark_mode text not null default 'light' check (dark_mode in ('light', 'dark', 'system')),
  daily_reminder_enabled boolean not null default false,
  daily_reminder_time text not null default '20:00',
  voice_language text not null default 'id-ID' check (voice_language in ('id-ID', 'en-US'))
);

-- Storage bucket for compressed receipt photos
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- NOTE: Personal single-user starter RLS policies (open to anon key until Supabase Auth is enabled).
-- Replace `using (true)` with `using (auth.uid() = user_id)` when enabling multi-user auth.
alter table public.categories enable row level security;
alter table public.people enable row level security;
alter table public.receipt_images enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.split_bills enable row level security;
alter table public.debts enable row level security;
alter table public.app_settings enable row level security;

create policy "miskino_all_categories" on public.categories for all using (true) with check (true);
create policy "miskino_all_people" on public.people for all using (true) with check (true);
create policy "miskino_all_receipt_images" on public.receipt_images for all using (true) with check (true);
create policy "miskino_all_transactions" on public.transactions for all using (true) with check (true);
create policy "miskino_all_budgets" on public.budgets for all using (true) with check (true);
create policy "miskino_all_split_bills" on public.split_bills for all using (true) with check (true);
create policy "miskino_all_debts" on public.debts for all using (true) with check (true);
create policy "miskino_all_app_settings" on public.app_settings for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.categories,
  public.people,
  public.receipt_images,
  public.transactions,
  public.budgets,
  public.split_bills,
  public.debts,
  public.app_settings
to anon, authenticated;

-- Storage policies for receipts bucket (upsert requires SELECT + INSERT + UPDATE)
create policy "miskino_receipts_select" on storage.objects for select to anon, authenticated using (bucket_id = 'receipts');
create policy "miskino_receipts_insert" on storage.objects for insert to anon, authenticated with check (bucket_id = 'receipts');
create policy "miskino_receipts_update" on storage.objects for update to anon, authenticated using (bucket_id = 'receipts') with check (bucket_id = 'receipts');
create policy "miskino_receipts_delete" on storage.objects for delete to anon, authenticated using (bucket_id = 'receipts');
