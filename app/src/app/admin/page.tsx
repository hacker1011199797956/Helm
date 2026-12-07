import Link from "next/link";
import { requireAdmin } from "@/lib/admin-guard";
import { AppHeader } from "@/components/AppHeader";
import type { Client } from "@/lib/types";
import { getPlan } from "@/lib/plans";

export default async function AdminPage() {
  const { db } = await requireAdmin();

  const [{ data: clients }, { data: posts }] = await Promise.all([
    db.from("clients").select("*").order("created_at", { ascending: false }).returns<Client[]>(),
    db.from("posts").select("client_id, status, created_at"),
  ]);

  const stats = new Map<string, { draft: number; approved: number; published: number; last?: string }>();
  for (const p of posts ?? []) {
    const s = stats.get(p.client_id) ?? { draft: 0, approved: 0, published: 0 };
    s[p.status as "draft" | "approved" | "published"]++;
    if (!s.last || p.created_at > s.last) s.last = p.created_at;
    stats.set(p.client_id, s);
  }

  return (
    <>
      <AppHeader admin />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold">Admin: all clients</h1>
        <p className="mb-6 text-sm text-mute">
          {clients?.length ?? 0} clients · {posts?.length ?? 0} posts in total
        </p>
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft text-xs uppercase text-mute">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Drafts</th>
                <th className="px-4 py-3">Approved</th>
                <th className="px-4 py-3">Last generated</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {(clients ?? []).map((c) => {
                const s = stats.get(c.id);
                return (
                  <tr key={c.id} className="border-t border-line hover:bg-soft">
                    <td className="px-4 py-3 font-semibold">
                      <Link href={`/admin/clients/${c.id}`} className="underline">{c.business_name}</Link>
                      <div className="text-xs font-normal text-mute">{c.industry}</div>
                    </td>
                    <td className="px-4 py-3">{c.email}</td>
                    <td className="px-4 py-3">
                      {getPlan(c.plan)?.name ?? "None"}
                      {c.subscription_status && <div className="text-xs text-mute">{c.subscription_status}</div>}
                    </td>
                    <td className="px-4 py-3">{s?.draft ?? 0}</td>
                    <td className="px-4 py-3">{s?.approved ?? 0}</td>
                    <td className="px-4 py-3">{s?.last ? new Date(s.last).toLocaleDateString() : "never"}</td>
                    <td className="px-4 py-3">{new Date(c.created_at).toLocaleDateString()}</td>
                  </tr>
                );
              })}
              {!clients?.length && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-mute">No clients yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
