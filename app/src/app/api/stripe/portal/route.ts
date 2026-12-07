// POST /api/stripe/portal: opens Stripe's page where clients update their card,
// switch plans, download invoices or cancel.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { paymentsEnabled, stripe } from "@/lib/billing/stripe";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`, 303);

  const { data: client } = await supabase.from("clients").select("stripe_customer_id").maybeSingle();
  if (!paymentsEnabled() || !client?.stripe_customer_id) {
    return NextResponse.redirect(`${origin}/plans`, 303);
  }
  try {
    const session = await stripe().billingPortal.sessions.create({
      customer: client.stripe_customer_id,
      return_url: `${origin}/dashboard`,
    });
    return NextResponse.redirect(session.url, 303);
  } catch (err) {
    console.error("stripe portal failed", err);
    return NextResponse.redirect(`${origin}/plans?error=${encodeURIComponent("Billing page unavailable. Please try again.")}`, 303);
  }
}
