"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PLATFORMS, PLATFORM_LABELS, type Platform, type Post, type PostStatus } from "@/lib/types";
import { PostCard } from "./PostCard";

type Filter = "all" | PostStatus;

async function callGenerate(body: object): Promise<Post[]> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
  return json.posts as Post[];
}

export function Dashboard({ initialPosts, welcome, mayGenerate }: { initialPosts: Post[]; welcome: boolean; mayGenerate: boolean }) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [filter, setFilter] = useState<Filter>("draft");
  const [platforms, setPlatforms] = useState<Platform[]>([...PLATFORMS]);
  const [note, setNote] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { all: posts.length, draft: 0, approved: 0, published: 0 };
    posts.forEach((p) => c[p.status]++);
    return c;
  }, [posts]);
  const visible = filter === "all" ? posts : posts.filter((p) => p.status === filter);

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const created = await callGenerate({ platforms, instructions: note || undefined });
      setPosts((prev) => [...created, ...prev]);
      setFilter("draft");
      setNote("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  const replace = (p: Post) => setPosts((prev) => prev.map((x) => (x.id === p.id ? p : x)));
  const remove = (id: string) => setPosts((prev) => prev.filter((x) => x.id !== id));
  const regenerate = async (id: string, instructions?: string) => {
    const [p] = await callGenerate({ postId: id, instructions });
    replace(p);
  };

  return (
    <div className="space-y-8">
      {welcome && posts.length === 0 && (
        <div className="rounded-2xl bg-brand p-5 text-brand-ink">
          <p className="font-bold">You&apos;re all set!</p>
          <p className="text-sm">Click “Generate posts” below to get your first week of content.</p>
        </div>
      )}

      {!mayGenerate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink p-5">
          <div>
            <p className="font-bold">Choose a plan to start creating content</p>
            <p className="text-sm text-mute">50% off your first month. Plans from $50 for the first month.</p>
          </div>
          <Link href="/plans" className="btn-primary">See plans</Link>
        </div>
      )}

      <section className="card space-y-4">
        <div>
          <h1 className="text-xl font-bold">Create new content</h1>
          <p className="text-sm text-mute">
            A weekly pack: 3 Instagram, 2 Facebook and 2 Google posts, plus 1 newsletter. They arrive as drafts for you to review.
          </p>
        </div>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Platforms</legend>
          {PLATFORMS.map((p) => {
            const on = platforms.includes(p);
            return (
              <label key={p} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${on ? "border-ink bg-ink text-bg" : "border-line"}`}>
                <input type="checkbox" className="sr-only" checked={on}
                  onChange={() => setPlatforms(on ? platforms.filter((x) => x !== p) : [...platforms, p])} />
                {PLATFORM_LABELS[p]}
              </label>
            );
          })}
        </fieldset>
        <div>
          <label htmlFor="note" className="label">Anything special this week? <span className="font-normal text-mute">(optional)</span></label>
          <input id="note" className="input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. New autumn menu launches Friday; we're closed Monday for a holiday" />
        </div>
        {error && <p className="text-sm text-low" role="alert">{error}</p>}
        <button onClick={generate} disabled={generating || platforms.length === 0 || !mayGenerate} className="btn-primary">
          {generating ? "Writing your posts… (about a minute)" : "Generate posts"}
        </button>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap gap-2">
          {(["draft", "approved", "published", "all"] as Filter[]).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-sm capitalize ${filter === f ? "bg-ink text-bg" : "bg-soft"}`}>
              {f === "draft" ? "Drafts" : f} ({counts[f]})
            </button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="py-12 text-center text-mute">Nothing here yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((p) => (
              <PostCard key={p.id} post={p} onChange={replace} onDelete={remove} onRegenerate={regenerate} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
