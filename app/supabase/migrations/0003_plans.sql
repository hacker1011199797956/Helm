-- =====================================================================
-- Helm app: plan column for Stripe payments
-- Paste into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- Only the server (Stripe webhook, using the secret key) writes this column.
-- Clients can read it but not change it.
-- =====================================================================
alter table public.clients add column if not exists plan text
  check (plan in ('basic', 'receptionist', 'pro'));

grant select on public.clients to authenticated;
grant all on public.clients to service_role;
