// Talks to Stripe. SERVER ONLY: the secret key never reaches the browser.
import "server-only";
import Stripe from "stripe";
import { FIRST_MONTH_DISCOUNT_PERCENT, PLANS, type PlanId } from "@/lib/plans";

/** True once STRIPE_SECRET_KEY is set. Until then the app works without payments. */
export const paymentsEnabled = () => !!process.env.STRIPE_SECRET_KEY;

let client: Stripe | null = null;
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

const COUPON_ID = `helm-first-month-${FIRST_MONTH_DISCOUNT_PERCENT}`;
const lookupKey = (plan: PlanId, amount: number) => `helm_${plan}_monthly_${amount}`;

/**
 * Finds this plan's monthly price in Stripe, creating the product and price the
 * first time. So you don't need to set up products by hand in Stripe.
 */
export async function ensurePrice(planId: PlanId): Promise<string> {
  const plan = PLANS.find((p) => p.id === planId)!;
  const key = lookupKey(plan.id, plan.monthly);
  const existing = await stripe().prices.list({ lookup_keys: [key], active: true, limit: 1 });
  if (existing.data[0]) return existing.data[0].id;

  const price = await stripe().prices.create({
    currency: "usd",
    unit_amount: plan.monthly * 100,
    recurring: { interval: "month" },
    lookup_key: key,
    product_data: { name: `Helm ${plan.name}` },
    metadata: { plan: plan.id },
  });
  return price.id;
}

/** The "50% off your first month" coupon, created the first time it's needed. */
export async function ensureCoupon(): Promise<string> {
  try {
    return (await stripe().coupons.retrieve(COUPON_ID)).id;
  } catch {
    const coupon = await stripe().coupons.create({
      id: COUPON_ID,
      name: `${FIRST_MONTH_DISCOUNT_PERCENT}% off your first month`,
      percent_off: FIRST_MONTH_DISCOUNT_PERCENT,
      duration: "once",
    });
    return coupon.id;
  }
}
