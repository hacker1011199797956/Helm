import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { paymentsEnabled } from "@/lib/billing/stripe";
import { ACTIVE_STATUSES, FIRST_MONTH_DISCOUNT_PERCENT, PLANS, firstMonthPrice, getPlan } from "@/lib/plans";

export default async function PlansPage({ searchParams }: PageProps<"/plans">) {
  const { supabase } = await requireUser();
  const { data: client } = await supabase
    .from("clients").select("plan, subscription_status").maybeSingle();
  if (!client) redirect("/onboarding");

  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const cancelled = params.cancelled === "1";
  const active = !!client.subscription_status && ACTIVE_STATUSES.includes(client.subscription_status);
  const current = active ? getPlan(client.plan) : null;
  const enabled = paymentsEnabled();

  return (
    <main className="w-full">
      <div className="mx-auto max-w-5xl px-4 py-6"><Logo href="/dashboard" /></div>
      <section className="mx-auto max-w-5xl px-4 pb-20">
        <div className="mb-10 text-center">
          <p className="mb-3 inline-block rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-ink">
            {FIRST_MONTH_DISCOUNT_PERCENT}% off your first month
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">Choose your plan</h1>
          <p className="mt-2 text-mute">No setup fees. Cancel any time. Prices in US dollars.</p>
        </div>

        {error && <p className="mb-6 rounded-xl border border-low p-3 text-center text-sm text-low">{error}</p>}
        {cancelled && <p className="mb-6 text-center text-sm text-mute">No problem: you weren&apos;t charged. Pick a plan whenever you&apos;re ready.</p>}
        {!enabled && (
          <p className="mb-6 rounded-xl bg-soft p-3 text-center text-sm">
            Payments aren&apos;t switched on yet (test mode). You can still use the app for free.
          </p>
        )}
        {current && (
          <div className="mb-8 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-soft p-4 text-sm">
            You&apos;re on the <strong>{current.name}</strong> plan.
            <form action="/api/stripe/portal" method="post">
              <button className="btn-ghost">Manage billing</button>
            </form>
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.id} className={`card flex flex-col ${p.highlight ? "border-2 border-ink" : ""}`}>
              {p.highlight && <span className="mb-2 self-start rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-bg">Most popular</span>}
              <h2 className="text-xl font-bold">{p.name}</h2>
              <p className="mt-1 min-h-10 text-sm text-mute">{p.tagline}</p>

              <div className="mt-4">
                <span className="text-4xl font-bold">${firstMonthPrice(p)}</span>
                <span className="ml-2 text-lg text-mute line-through">${p.monthly}</span>
                <p className="text-sm text-mute">first month, then ${p.monthly}/month</p>
              </div>

              <ul className="my-5 space-y-2 text-sm">
                {p.includes && <li className="font-semibold">{p.includes}, plus:</li>}
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><span aria-hidden className="font-bold">✓</span>{f}</li>
                ))}
              </ul>

              <form action="/api/stripe/checkout" method="post" className="mt-auto">
                <input type="hidden" name="plan" value={p.id} />
                <button disabled={!enabled || active} className={`w-full ${p.highlight ? "btn-primary" : "btn-ghost"}`}>
                  {current?.id === p.id ? "Your current plan" : `Start for $${firstMonthPrice(p)}`}
                </button>
              </form>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-mute">
          Payments are processed securely by Stripe. Paid ad spend is billed by Google and Meta, not by Helm.
        </p>
        <p className="mt-4 text-center text-sm">
          <Link href="/dashboard" className="underline">{active ? "Back to dashboard" : "Look around first"}</Link>
        </p>
      </section>
    </main>
  );
}
