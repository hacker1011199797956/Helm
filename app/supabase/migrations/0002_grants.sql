-- =====================================================================
-- Helm app: table permissions
-- Newer Supabase projects don't automatically let logged-in users or the
-- server use new tables. This gives exactly the access the app needs.
-- Row Level Security (from 0001_init.sql) still limits each client to their own rows.
-- Paste into Supabase -> SQL Editor -> New query -> Run. Safe to run more than once.
-- =====================================================================

grant usage on schema public to authenticated, service_role;

-- Logged-in clients: read their own rows, and write only these columns.
grant select on public.clients, public.posts, public.generations to authenticated;
grant delete on public.posts to authenticated;

grant insert (id, email, business_name, industry, location, website, brand_voice,
              target_audience, products_services, goals, example_posts)
  on public.clients to authenticated;
grant update (id, email, business_name, industry, location, website, brand_voice,
              target_audience, products_services, goals, example_posts)
  on public.clients to authenticated;

grant insert (client_id, platform, status, title, content, hashtags, image_idea)
  on public.posts to authenticated;
grant update (status, title, content, hashtags, image_idea)
  on public.posts to authenticated;

grant insert (client_id, post_count) on public.generations to authenticated;

-- The server's secret key (admin page, future Stripe/auto-posting) can do everything.
grant all on public.clients, public.posts, public.generations to service_role;
