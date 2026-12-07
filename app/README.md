# Helm app (app.usehelm.ai)

The client app: clients log in, fill in their business profile, and get AI-written
Instagram, Facebook, Google Business and email newsletter content to edit and approve.

- **Next.js 16** (App Router, TypeScript) on **Vercel**
- **Supabase** for the database and login (email + Google)
- **Claude API** (`claude-opus-5-5`) for writing the content
- **Tailwind CSS** for styling

Your marketing website (the files at the top of this repo) is separate and unchanged.

---

## Where things are

| What | File |
|---|---|
| Database tables + security rules | `supabase/migrations/0001_init.sql` |
| Login / sign-up page | `src/app/login/` |
| Google + email link landing | `src/app/auth/callback/route.ts` |
| Onboarding / business profile | `src/app/onboarding/` |
| The AI prompt (edit this to change the writing style) | `src/lib/ai/generate.ts` |
| The `/api/generate` route | `src/app/api/generate/route.ts` |
| Client dashboard | `src/app/dashboard/` |
| Admin pages | `src/app/admin/` |
| Who is admin | `ADMIN_EMAILS` environment variable |
| Logged-out redirect rules | `src/lib/supabase/proxy.ts` |
| Future auto-posting + Stripe | `src/lib/integrations/` (see the README there) |

**Security model:**
- Every table has Row Level Security turned on, so a client can only read or change their own rows.
- The Claude key and the Supabase secret key are only read by server code. Files marked
  `import "server-only"` make the build fail if browser code ever imports them.
- The admin pages check your email against `ADMIN_EMAILS`. Everyone else gets a "404 not found".

---

# Setup guide (step by step)

You only do this once. Allow about an hour. Do the steps in order.

## Step 1. Create a Supabase project (database + login)

1. Go to **supabase.com**, sign up, and click **New project**.
2. Name it `helm`, choose a strong database password (save it in your password manager),
   and pick the region closest to your clients. Click **Create**. Wait about 2 minutes.
3. In the left menu click **SQL Editor**, then **New query**.
4. Open the file `app/supabase/migrations/0001_init.sql` from this repo, copy **all** of it,
   paste it into the editor, and click **Run**. You should see "Success. No rows returned".
   Then click **New query** again and do the same with `app/supabase/migrations/0002_grants.sql`,
   and then `app/supabase/migrations/0003_plans.sql`.
5. Check it worked: left menu, **Table Editor**. You should see `clients`, `posts` and
   `generations`, each marked as RLS-enabled.
6. Left menu, **Project Settings**, then **API Keys**. Keep this tab open. You'll copy three values:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`; it may be under **Data API**)
   - **Publishable key** (starts `sb_publishable_`). Older projects call it the **anon** key.
   - **Secret key** (starts `sb_secret_`). Older projects call it the **service_role** key.
     **Never share this one or paste it anywhere except Vercel.**

## Step 2. Set up login URLs in Supabase

1. In Supabase: **Authentication**, then **URL Configuration**.
2. **Site URL**: `https://app.usehelm.ai`
3. **Redirect URLs**: click **Add URL** and add both of these:
   - `https://app.usehelm.ai/**`
   - `http://localhost:3000/**` (lets you test on your own computer later)
4. Click **Save**.

Email sign-up works straight away. Supabase sends a "confirm your email" message.
Its built-in email service only sends a few emails per hour, which is fine for testing.
Before launch, see the checklist item about custom email (SMTP).

## Step 3. Turn on "Continue with Google"

1. Go to **console.cloud.google.com** and create a project called `Helm`.
2. Search for **Google Auth Platform** (or **OAuth consent screen**) and click **Get started**:
   - App name: `Helm`. Support email: yours. Audience: **External**. Finish.
   - Under **Branding**, add `usehelm.ai` as an authorized domain, plus your privacy and terms
     links: `https://usehelm.ai/privacy.html` and `https://usehelm.ai/terms.html`.
3. Go to **Clients**, then **Create client**:
   - Application type: **Web application**
   - **Authorized redirect URIs**: add `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`.
     Use your real Project URL from Step 1.6, plus `/auth/v1/callback`.
   - Click **Create**, then copy the **Client ID** and **Client secret**.
4. Back in Supabase: **Authentication**, **Sign In / Providers**, **Google**. Turn it on,
   paste the Client ID and Client secret, and click **Save**.
5. In Google, go to **Audience** and click **Publish app**. Until you do this, only test users can log in.

## Step 4. Get a Claude API key

1. Go to **console.anthropic.com** and sign up.
2. **Settings**, then **Billing**: add a card and buy some credits (start with $20).
3. **Settings**, then **Limits**: set a monthly spend limit you're comfortable with.
4. **API Keys**, then **Create Key**. Name it `helm-production`. Copy it (it starts `sk-ant-`).
   You only see it once. **Never share it or put it in code.**

Rough cost: one weekly pack (8 posts) costs a few cents. The app also stops each client at
60 posts per day. You can change that with `GENERATE_DAILY_LIMIT`.

## Step 5. Put the app on Vercel

1. Go to **vercel.com** and log in with GitHub.
2. Click **Add New**, then **Project**, and import the **Helm** repository.
   (If your main website is already a Vercel project from this repo, that's fine. This
   creates a second, separate project.)
3. On the setup screen:
   - **Project name**: `helm-app`
   - **Root Directory**: click **Edit** and choose `app`. **This is important.**
   - Framework: it should say **Next.js** automatically.
4. Open **Environment Variables** and add each of these (name on the left, value on the right):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL from Step 1.6 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your publishable (anon) key |
   | `SUPABASE_SECRET_KEY` | your secret (service_role) key |
   | `ANTHROPIC_API_KEY` | your Claude key from Step 4 |
   | `NEXT_PUBLIC_SITE_URL` | `https://app.usehelm.ai` |
   | `ADMIN_EMAILS` | the email you'll log in with as admin, e.g. `you@usehelm.ai` |
   | `GENERATE_DAILY_LIMIT` | `60` |

5. Click **Deploy** and wait about 2 minutes. You'll get a test address like `helm-app.vercel.app`.

## Step 6. Connect app.usehelm.ai

1. In the Vercel project: **Settings**, **Domains**, **Add**, then type `app.usehelm.ai`.
2. Vercel shows a DNS record to add. It's usually type **CNAME**, name **app**, and a value
   like `cname.vercel-dns.com` (copy the exact value Vercel shows you).
3. Log in to wherever you bought `usehelm.ai` (for example Cloudflare, GoDaddy or Namecheap),
   open its DNS settings, and add that record. On Cloudflare, set the proxy cloud to **grey (DNS only)**.
4. Wait 5 to 60 minutes. Vercel shows a green tick when it's working.

## Step 7. Test it yourself

1. Open `https://app.usehelm.ai`. You should land on the login page.
2. Click **Create an account**, use the email you put in `ADMIN_EMAILS`, confirm it from your
   inbox, and fill in the business profile (make up a test business).
3. On the dashboard, click **Generate posts** and wait about a minute. Drafts appear.
4. Try **Edit**, **Approve**, **Regenerate**, **Copy** and **Delete** on a post.
5. Log out and click **Continue with Google** to test Google login.
6. Log in as your admin email, click **Admin** in the top bar, and check that you see your test client.
7. Log in as a second, non-admin account. Check it can't see the first account's posts,
   and that `https://app.usehelm.ai/admin` shows "404".

## Step 8. Link your main site to the app

Add a "Log in" or "Get started" link on usehelm.ai pointing to `https://app.usehelm.ai`
(and `https://app.usehelm.ai/login?mode=signup` for sign-up).

---

## Payments (Stripe)

The sign-up flow is: **create account → business profile → "What we do" page → choose a plan → Stripe payment page → dashboard**.
Plans and prices live in `src/lib/plans.ts` (Basic $100, AI Receptionist $250, Pro $450, all 50% off the first month).
You don't create products in Stripe by hand: the app creates the prices and the "50% off first month" coupon automatically.

Until you add the Stripe keys, payments are switched off and everyone can use the app for free.

1. **Database:** run `app/supabase/migrations/0003_plans.sql` in the Supabase SQL Editor (adds the `plan` column).
2. **Create a Stripe account** at stripe.com. Stay in **Test mode** (the switch at the top) while you try it out.
3. **Secret key:** Stripe → **Developers → API keys** → copy the **Secret key** (`sk_test_...`).
   In Vercel → Settings → Environment Variables, add `STRIPE_SECRET_KEY` with that value.
4. **Webhook** (how Stripe tells the app someone paid): Stripe → **Developers → Webhooks → Add endpoint**.
   - Endpoint URL: `https://YOUR-APP.vercel.app/api/stripe/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`
   - Save, then click **Reveal** under "Signing secret" (`whsec_...`) and add it in Vercel as `STRIPE_WEBHOOK_SECRET`.
5. **Billing page for clients:** Stripe → **Settings → Billing → Customer portal** → click **Save** (turn on
   "switch plans" and "cancel" if you like). This powers the "Manage billing" button.
6. **Redeploy** in Vercel (Deployments → ⋯ → Redeploy) so it picks up the new keys.
7. **Test:** sign up a new account, pick a plan, and pay with Stripe's test card `4242 4242 4242 4242`,
   any future date, any 3-digit code. You should land on the dashboard, and **Admin** shows the plan.
8. **Go live:** switch Stripe to **Live mode**, complete Stripe's business verification, then repeat steps 3–6
   with the live keys (`sk_live_...` and a new live webhook). Real cards are charged from then on.

---

## Running it on your own computer (optional)

You only need this if you want to change the code and preview it before it goes live.

1. Install **Node.js 22** from nodejs.org.
2. In a terminal:
   ```bash
   cd app
   npm install
   cp .env.example .env.local     # then open .env.local and paste your real values
   npm run dev
   ```
3. Open http://localhost:3000.

## Changing the AI's writing

Everything Claude is told lives in `src/lib/ai/generate.ts`:
- `SYSTEM_PROMPT`: the marketing rules (tone, length per platform, things to avoid).
- `DEFAULT_COUNTS`: how many posts of each kind are in a weekly pack.
- `effort: "medium"`: raise it to `"high"` for more careful writing (slower, costs more).
