# Future integrations (not built yet)

These are the planned places to plug in features that were intentionally left out
of version 1. Nothing here runs today.

## Auto-posting (Meta / Google)
- `social.ts` defines the `SocialPublisher` interface. Each network gets one file
  (for example `meta.ts`, `google-business.ts`) that implements it.
- Each client's OAuth tokens go in a new `social_connections` table
  (client_id, provider, access_token encrypted, refresh_token, expires_at),
  with RLS so a client can only see their own, and tokens only read on the server.
- Add routes `/api/connect/[provider]` (start OAuth) and `/api/connect/[provider]/callback`.
- The `posts` table already has `published_at` and `external_post_id`, and the
  `published` status can only be set by the server.

## Payments (Stripe)
- `billing.ts` defines the helpers to fill in.
- The `clients` table already has `stripe_customer_id` and `subscription_status`.
  Clients cannot edit those columns, only the server can.
- Add `/api/stripe/checkout` (creates a Checkout session) and `/api/stripe/webhook`
  (updates `subscription_status` using the admin client).
- Then check `subscription_status` at the top of `/api/generate`.
