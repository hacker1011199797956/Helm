// POST /api/stripe/checkout  (form field: plan)
// Sends the client to Stripe's secure payment page. Card details never touch our server.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureCoupon, ensurePrice, paymentsEnabled, stripe } from "@/lib/billing/stripe";
import { ACTIVE_STATUSES, getPlan } from "@/lib/plans";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const back = (msg: string) => NextResponse.redirect(`${origin}/plans?error=${encodeURIComponent(msg)}`, 303);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login?next=/plans`, 303);
  if (!paymentsEnabled()) return back("Payments aren't switched on yet.");

  const form = await request.formData();
  const plan = getPlan(String(form.get("plan")));
  if (!plan) return back("Please choose a plan.");

  const { data: client } = await supabase
    .from("clients").select("id, email, stripe_customer_id, subscription_status").maybeSingle();
  if (!client) return NextResponse.redirect(`${origin}/onboarding`, 303);
  if (client.subscription_status && ACTIVE_STATUSES.includes(client.subscription_status)) {
    return back("You already have a plan. Use “Manage billing” to change it.");
  }

  try {
    const [price, coupon] = await Promise.all([ensurePrice(plan.id), ensureCoupon()]);
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      discounts: [{ coupon }],
      client_reference_id: client.id,
      ...(client.stripe_customer_id
        ? { customer: client.stripe_customer_id }
        : { customer_email: client.email ?? user.email ?? undefined }),
      subscription_data: { metadata: { client_id: client.id, plan: plan.id } },
      metadata: { client_id: client.id, plan: plan.id },
      success_url: `${origin}/dashboard?subscribed=1`,
      cancel_url: `${origin}/plans?cancelled=1`,
    });
    return NextResponse.redirect(session.url!, 303);
  } catch (err) {
    console.error("stripe checkout failed", err);
    return back("We couldn't open the payment page. Please try again.");
  }
}
