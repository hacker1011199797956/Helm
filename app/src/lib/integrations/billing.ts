// Who may generate content. Until Stripe is set up (no STRIPE_SECRET_KEY),
// everyone can, so the app keeps working while you test.
import "server-only";
import { paymentsEnabled } from "@/lib/billing/stripe";
import { ACTIVE_STATUSES } from "@/lib/plans";

export function canGenerate(subscriptionStatus: string | null): boolean {
  if (!paymentsEnabled()) return true;
  return !!subscriptionStatus && ACTIVE_STATUSES.includes(subscriptionStatus);
}
