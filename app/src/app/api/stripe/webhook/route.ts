// POST /api/stripe/webhook: Stripe calls this when someone pays, changes plan or cancels.
// We check Stripe's signature, then record the client's plan and status in the database.
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/billing/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan } from "@/lib/plans";

function planOf(sub: Stripe.Subscription): string | null {
  const price = sub.items.data[0]?.price;
  const fromPrice = price?.metadata?.plan;
  return getPlan(fromPrice)?.id ?? getPlan(sub.metadata?.plan)?.id ?? null;
}

async function save(sub: Stripe.Subscription, clientIdHint?: string | null) {
  const db = createAdminClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const clientId = clientIdHint ?? sub.metadata?.client_id ?? null;

  const fields = {
    stripe_customer_id: customerId,
    subscription_status: sub.status, // active, past_due, canceled, ...
    plan: sub.status === "canceled" ? null : planOf(sub),
  };
  const query = clientId
    ? db.from("clients").update(fields).eq("id", clientId)
    : db.from("clients").update(fields).eq("stripe_customer_id", customerId);
  const { error } = await query;
  if (error) throw error;
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          await save(await stripe().subscriptions.retrieve(subId), session.client_reference_id);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await save(event.data.object);
        break;
    }
  } catch (err) {
    console.error("stripe webhook failed", event.type, err);
    return NextResponse.json({ error: "handler failed" }, { status: 500 }); // Stripe will retry
  }
  return NextResponse.json({ received: true });
}
