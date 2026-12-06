-- Security test for the database rules. For developers: runs on a plain local Postgres.
-- Usage: createdb t; psql -d t -f mock_supabase.sql; psql -d t -f ../migrations/0001_init.sql; psql -d t -f rls_test.sql
\set ON_ERROR_STOP 0
insert into auth.users values ('11111111-1111-1111-1111-111111111111','alice@a.com'),('22222222-2222-2222-2222-222222222222','bob@b.com');

-- ===== Alice =====
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
insert into clients (id,email,business_name,industry,brand_voice,target_audience,products_services,goals)
  values ('11111111-1111-1111-1111-111111111111','alice@a.com','Alice Cafe','Cafe','warm','locals','coffee','more sales');
\echo 'EXPECT FAIL: Alice creates a profile for Bob'
insert into clients (id,business_name,industry,brand_voice,target_audience,products_services,goals)
  values ('22222222-2222-2222-2222-222222222222','Fake','x','x','x','x','x');
\echo 'EXPECT FAIL: Alice sets her own subscription_status'
update clients set subscription_status='active' where id='11111111-1111-1111-1111-111111111111';
insert into posts (client_id,platform,content) values ('11111111-1111-1111-1111-111111111111','instagram','alice post');
\echo 'EXPECT FAIL: Alice inserts an already-published post'
insert into posts (client_id,platform,content,status) values ('11111111-1111-1111-1111-111111111111','instagram','x','published');
update posts set status='approved';
\echo 'EXPECT FAIL: Alice marks a post published'
update posts set status='published';
insert into generations (client_id, post_count) values ('11111111-1111-1111-1111-111111111111', 8);
\echo 'EXPECT 0 rows deleted: Alice tries to reset her daily limit'
delete from generations;
reset role;

-- ===== Bob =====
set role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
\echo 'EXPECT 0 / 0 / 0: Bob counts Alice''s clients, posts, generations'
select (select count(*) from clients) c, (select count(*) from posts) p, (select count(*) from generations) g;
\echo 'EXPECT FAIL: Bob inserts a post into Alice''s account'
insert into posts (client_id,platform,content) values ('11111111-1111-1111-1111-111111111111','instagram','hack');
\echo 'EXPECT UPDATE 0 / DELETE 0: Bob edits and deletes Alice''s post'
update posts set content='hacked';
delete from posts;
reset role;

-- ===== Logged-out visitor =====
set role anon; select set_config('request.jwt.claim.sub','',false);
\echo 'EXPECT FAIL permission denied: anon reads clients'
select count(*) from clients;
reset role;

-- ===== Admin (secret key) =====
set role service_role;
\echo 'EXPECT 1 / 1 approved alice post untouched: admin sees all'
select (select count(*) from clients) c, status, content from posts;
reset role;
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
\echo 'EXPECT OK: Alice upserts (edits) her own profile like the app does'
insert into clients (id,email,business_name,industry,brand_voice,target_audience,products_services,goals)
  values ('11111111-1111-1111-1111-111111111111','alice@a.com','Alice Cafe 2','Cafe','warm','locals','coffee','more sales')
  on conflict (id) do update set business_name=excluded.business_name, email=excluded.email, industry=excluded.industry;
\echo 'EXPECT OK: Alice edits content/title/hashtags and status like the dashboard does'
update posts set content='edited', title=null, hashtags='{a,b}', image_idea='x', status='draft';
\echo 'EXPECT FAIL: Alice moves her post to Bob'
update posts set client_id='22222222-2222-2222-2222-222222222222';
\echo 'EXPECT FAIL: Alice fakes published_at'
update posts set published_at=now();
\echo 'EXPECT 1: generations still there'
select count(*) from generations;
select business_name, subscription_status from clients;
reset role;
