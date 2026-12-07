# Future integrations

## Payments (Stripe): BUILT
See `src/lib/billing/stripe.ts`, `src/app/plans/`, and `src/app/api/stripe/`.
Setup steps are in the main README under "Payments".

## Auto-posting (Meta / Google): not built yet
- `social.ts` defines the `SocialPublisher` interface. Each network gets one file
  (for example `meta.ts`, `google-business.ts`) that implements it.
- Each client's OAuth tokens go in a new `social_connections` table
  (client_id, provider, access_token encrypted, refresh_token, expires_at),
  with RLS so a client can only see their own, and tokens only read on the server.
- Add routes `/api/connect/[provider]` (start OAuth) and `/api/connect/[provider]/callback`.
- The `posts` table already has `published_at` and `external_post_id`, and the
  `published` status can only be set by the server.
