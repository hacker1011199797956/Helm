import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { AppHeader } from "@/components/AppHeader";
import { PLATFORM_LABELS, type Client, type Post } from "@/lib/types";

export default async function AdminClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;

  const { data: client } = await db.from("clients").select("*").eq("id", id).maybeSingle<Client>();
  if (!client) notFound();
  const { data: posts } = await db
    .from("posts").select("*").eq("client_id", id)
    .order("created_at", { ascending: false }).returns<Post[]>();

  const profile: [string, string | null][] = [
    ["Email", client.email],
    ["Plan", client.plan ? `${client.plan} (${client.subscription_status})` : client.subscription_status],
    ["Industry", client.industry],
    ["Location", client.location],
    ["Website", client.website],
    ["Brand voice", client.brand_voice],
    ["Target audience", client.target_audience],
    ["Products / services", client.products_services],
    ["Goals", client.goals],
    ["Example posts", client.example_posts],
  ];

  return (
    <>
      <AppHeader admin />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Link href="/admin" className="text-sm underline">← All clients</Link>
        <h1 className="mt-2 mb-6 text-2xl font-bold">{client.business_name}</h1>

        <section className="card mb-8">
          <dl className="grid gap-4 sm:grid-cols-2">
            {profile.filter(([, v]) => v).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-semibold uppercase text-mute">{k}</dt>
                <dd className="whitespace-pre-wrap text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <h2 className="mb-4 text-lg font-bold">Posts ({posts?.length ?? 0})</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {(posts ?? []).map((p) => (
            <article key={p.id} className="card space-y-2">
              <div className="flex justify-between text-xs">
                <span className="rounded-full bg-soft px-2 py-0.5 font-semibold">{PLATFORM_LABELS[p.platform]}</span>
                <span className="capitalize">{p.status} · {new Date(p.created_at).toLocaleDateString()}</span>
              </div>
              {p.title && <p className="font-semibold">Subject: {p.title}</p>}
              <p className="whitespace-pre-wrap text-sm">{p.content}</p>
              {p.hashtags.length > 0 && <p className="text-sm text-mute">{p.hashtags.map((t) => `#${t}`).join(" ")}</p>}
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
