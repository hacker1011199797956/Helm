import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";

const SERVICES = [
  { icon: "📱", title: "Social media, handled",
    text: "Fresh Instagram and Facebook posts every week, written in your voice with hashtags and photo ideas. We post them for you." },
  { icon: "📣", title: "Ads that pay for themselves",
    text: "Our team sets up and manages your Google and Meta ads, tests what works and moves budget to the ads that bring customers. (Pro plan)" },
  { icon: "✉️", title: "A weekly newsletter",
    text: "A friendly email to your customers every week: specials, news and a reason to come back. Written and ready to send." },
  { icon: "📍", title: "Show up on Google",
    text: "Regular Google Business Profile posts and up-to-date listings so locals find you first when they search nearby." },
  { icon: "⭐", title: "More 5-star reviews",
    text: "We ask happy customers for reviews and write thoughtful replies to every review, good or bad." },
  { icon: "📞", title: "A receptionist that never sleeps",
    text: "Our AI receptionist answers every call 24/7, books appointments, takes messages and texts you a summary. (AI Receptionist and Pro plans)" },
  { icon: "🎉", title: "Promotions planned for you",
    text: "Holidays, local events and slow days: we plan campaigns ahead of time so you're never scrambling." },
  { icon: "📊", title: "Know what's working",
    text: "A simple monthly report showing what we did and what it brought in, in plain English." },
];

const STEPS = [
  { title: "You told us about your business", text: "Done! That's how we learn your voice, customers and goals." },
  { title: "We create your content", text: "Posts, emails and campaigns, written by AI and checked by our team." },
  { title: "You approve in one click", text: "Change anything you like, or just hit approve. We take it from there." },
  { title: "Customers come in", text: "We publish, run your ads, answer your calls and report on the results." },
];

export default async function WelcomePage() {
  const { supabase } = await requireUser();
  const { data: client } = await supabase.from("clients").select("business_name").maybeSingle();
  if (!client) redirect("/onboarding");

  return (
    <main className="w-full">
      <div className="mx-auto max-w-5xl px-4 py-6"><Logo href="/dashboard" /></div>

      <section className="mx-auto max-w-3xl px-4 pt-6 pb-14 text-center">
        <p className="mb-3 inline-block rounded-full bg-brand px-3 py-1 text-xs font-semibold text-brand-ink">
          Welcome, {client.business_name}
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Your marketing, done for you.</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-mute">
          Helm is an AI marketing company. Our AI and our team run your social media, ads, emails, reviews and
          phone calls, so you can sit back and focus on running your business.
        </p>
      </section>

      <section className="bg-soft py-14">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-8 text-center text-2xl font-bold">What we do for you</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <div key={s.title} className="card">
                <div className="mb-2 text-2xl" aria-hidden>{s.icon}</div>
                <h3 className="mb-1 font-bold">{s.title}</h3>
                <p className="text-sm text-mute">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <h2 className="mb-8 text-center text-2xl font-bold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card">
              <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand font-bold text-brand-ink">{i + 1}</span>
              <h3 className="mb-1 font-bold">{s.title}</h3>
              <p className="text-sm text-mute">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 text-center">
        <div className="rounded-2xl bg-ink p-8 text-bg">
          <h2 className="text-2xl font-bold">Get 50% off your first month</h2>
          <p className="mt-2 opacity-80">Plans from $100/month. No setup fees, cancel any time.</p>
          <Link href="/plans" className="btn-primary mt-6 px-6 py-3 text-base">Choose your plan →</Link>
        </div>
      </section>
    </main>
  );
}
