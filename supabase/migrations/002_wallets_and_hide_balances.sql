-- Multi-wallet / card support + hide balance preference.
alter table public.app_settings
  add column if not exists hide_balances boolean not null default false;

alter table public.app_settings
  add column if not exists wallets jsonb not null default '[]'::jsonb;
