-- =====================================================================
-- Helm app: database setup
-- Paste this whole file into Supabase -> SQL Editor -> "New query" -> Run.
-- It is safe to run once on a fresh project.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. CLIENTS: one row per business. The row's id IS the user's login id,
--    so "one login = one business".
-- ---------------------------------------------------------------------
create table public.clients (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text,
  business_name     text not null,
  industry          text not null,
  location          text,
  website           text,
  brand_voice       text not null,
  target_audience   text not null,
  products_services text not null,
  goals             text not null,
  example_posts     text,

  -- Future: Stripe billing. Filled in later by a Stripe webhook (server only).
  stripe_customer_id  text,
  subscription_status text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. POSTS: generated content. Every post belongs to exactly one client.
-- ---------------------------------------------------------------------
create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.clients (id) on delete cascade,
  platform    text not null check (platform in ('instagram', 'facebook', 'email', 'google_business')),
  status      text not null default 'draft' check (status in ('draft', 'approved', 'published')),
  title       text,             -- newsletter subject line (email only)
  content     text not null,    -- caption / post body / newsletter body
  hashtags    text[] not null default '{}',
  image_idea  text,             -- suggested photo or graphic

  -- Future: auto-posting. Filled in once a post is sent to Meta/Google.
  published_at      timestamptz,
  external_post_id  text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_client_created_idx on public.posts (client_id, created_at desc);

-- ---------------------------------------------------------------------
-- 2b. GENERATIONS: a log of each AI request, used for the daily limit.
-- ---------------------------------------------------------------------
create table public.generations (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.clients (id) on delete cascade,
  post_count  int  not null check (post_count between 1 and 50),
  created_at  timestamptz not null default now()
);
create index generations_client_created_idx on public.generations (client_id, created_at desc);

-- Keep updated_at fresh automatically.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY: each client can only ever touch their own rows.
--    (The admin page uses the server-only secret key, which bypasses RLS.)
-- ---------------------------------------------------------------------
alter table public.clients enable row level security;
alter table public.posts   enable row level security;
alter table public.generations enable row level security;

-- clients: you can see, create and edit only the row whose id is your login id.
create policy "clients: read own"   on public.clients for select to authenticated
  using (id = (select auth.uid()));
create policy "clients: insert own" on public.clients for insert to authenticated
  with check (id = (select auth.uid()));
create policy "clients: update own" on public.clients for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Logged-in users may only write these columns. The billing columns
-- (stripe_customer_id, subscription_status) are left out on purpose: only the server can set them.
revoke insert, update on public.clients from authenticated;
grant insert (id, email, business_name, industry, location, website, brand_voice,
              target_audience, products_services, goals, example_posts)
  on public.clients to authenticated;
grant update (id, email, business_name, industry, location, website, brand_voice,
              target_audience, products_services, goals, example_posts)
  on public.clients to authenticated;

-- posts: you can see, create, edit and delete only your own posts.
create policy "posts: read own"   on public.posts for select to authenticated
  using (client_id = (select auth.uid()));
create policy "posts: insert own" on public.posts for insert to authenticated
  with check (client_id = (select auth.uid()) and status = 'draft');
create policy "posts: update own" on public.posts for update to authenticated
  using (client_id = (select auth.uid()))
  -- Clients may set draft/approved. Only the server (auto-posting, later) sets 'published'.
  with check (client_id = (select auth.uid()) and status in ('draft', 'approved'));
create policy "posts: delete own" on public.posts for delete to authenticated
  using (client_id = (select auth.uid()));

-- Logged-in users may only write these columns. published_at / external_post_id are
-- left out on purpose (only the server sets them), and a post can't be moved to another client.
revoke insert, update on public.posts from authenticated;
grant insert (client_id, platform, status, title, content, hashtags, image_idea)
  on public.posts to authenticated;
grant update (status, title, content, hashtags, image_idea)
  on public.posts to authenticated;

-- generations rows are written once and never changed.
revoke update, delete on public.generations from authenticated;

-- generations: read and add your own; never edit or delete (so the limit can't be reset).
create policy "generations: read own"   on public.generations for select to authenticated
  using (client_id = (select auth.uid()));
create policy "generations: insert own" on public.generations for insert to authenticated
  with check (client_id = (select auth.uid()));

-- Logged-out visitors get nothing at all.
revoke all on public.clients from anon;
revoke all on public.posts   from anon;
revoke all on public.generations from anon;
