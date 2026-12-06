"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PLATFORM_LABELS, type Post, type PostStatus } from "@/lib/types";

export function PostCard({
  post,
  onChange,
  onDelete,
  onRegenerate,
}: {
  post: Post;
  onChange: (p: Post) => void;
  onDelete: (id: string) => void;
  onRegenerate: (id: string, instructions?: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(post.title ?? "");
  const [content, setContent] = useState(post.content);
  const [hashtags, setHashtags] = useState(post.hashtags.join(" "));
  const [busy, setBusy] = useState<null | "save" | "status" | "regen" | "delete">(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const locked = post.status === "published";

  async function update(fields: Partial<Post>, kind: "save" | "status") {
    setBusy(kind);
    setError(null);
    // Row Level Security makes sure this can only ever change the user's own post.
    const { data, error } = await createClient()
      .from("posts").update(fields).eq("id", post.id).select().single<Post>();
    setBusy(null);
    if (error) return setError("Couldn't save. Please try again.");
    onChange(data);
    return data;
  }

  async function save() {
    const tags = hashtags.split(/[\s,]+/).map((t) => t.replace(/^#/, "")).filter(Boolean);
    const saved = await update({ content, title: post.platform === "email" ? title : null, hashtags: tags }, "save");
    if (saved) setEditing(false);
  }

  const setStatus = (status: PostStatus) => update({ status }, "status");

  async function regenerate() {
    const extra = window.prompt("Regenerate this post. Any direction for the new version? (optional)", "");
    if (extra === null) return; // cancelled
    setBusy("regen");
    setError(null);
    try {
      await onRegenerate(post.id, extra || undefined);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this post?")) return;
    setBusy("delete");
    const { error } = await createClient().from("posts").delete().eq("id", post.id);
    setBusy(null);
    if (error) return setError("Couldn't delete. Please try again.");
    onDelete(post.id);
  }

  async function copy() {
    const tags = post.hashtags.length ? "\n\n" + post.hashtags.map((t) => `#${t}`).join(" ") : "";
    const subject = post.title ? `Subject: ${post.title}\n\n` : "";
    await navigator.clipboard.writeText(subject + post.content + tags);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // Keep local edit fields in sync when the post changes (e.g. after regenerate).
  const [lastSeen, setLastSeen] = useState(post.updated_at);
  if (post.updated_at !== lastSeen) {
    setLastSeen(post.updated_at);
    setTitle(post.title ?? "");
    setContent(post.content);
    setHashtags(post.hashtags.join(" "));
  }

  return (
    <article className={`card flex flex-col gap-3 ${busy === "regen" ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="rounded-full bg-soft px-2 py-0.5 font-semibold">{PLATFORM_LABELS[post.platform]}</span>
        <span className={`rounded-full px-2 py-0.5 font-semibold capitalize ${
          post.status === "approved" ? "bg-brand text-brand-ink" : post.status === "published" ? "bg-ink text-bg" : "border border-line"}`}>
          {post.status}
        </span>
      </div>

      {editing ? (
        <>
          {post.platform === "email" && (
            <input className="input font-semibold" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Subject line" />
          )}
          <textarea className="input min-h-48" value={content} onChange={(e) => setContent(e.target.value)} />
          {(post.platform === "instagram" || post.platform === "facebook") && (
            <input className="input" value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="hashtags separated by spaces" />
          )}
        </>
      ) : (
        <>
          {post.title && <p className="font-semibold">Subject: {post.title}</p>}
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{post.content}</p>
          {post.hashtags.length > 0 && (
            <p className="text-sm text-mute">{post.hashtags.map((t) => `#${t}`).join(" ")}</p>
          )}
        </>
      )}

      {post.image_idea && !editing && (
        <p className="rounded-xl bg-soft p-3 text-xs"><span className="font-semibold">Image idea:</span> {post.image_idea}</p>
      )}

      {error && <p className="text-sm text-low" role="alert">{error}</p>}

      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        {editing ? (
          <>
            <button onClick={save} disabled={!!busy} className="btn-primary">{busy === "save" ? "Saving…" : "Save"}</button>
            <button onClick={() => { setEditing(false); setContent(post.content); setTitle(post.title ?? ""); setHashtags(post.hashtags.join(" ")); }}
              className="btn-ghost">Cancel</button>
          </>
        ) : (
          <>
            {post.status === "draft" && (
              <button onClick={() => setStatus("approved")} disabled={!!busy} className="btn-primary">Approve</button>
            )}
            {post.status === "approved" && (
              <button onClick={() => setStatus("draft")} disabled={!!busy} className="btn-ghost">Back to draft</button>
            )}
            {!locked && <button onClick={() => setEditing(true)} disabled={!!busy} className="btn-ghost">Edit</button>}
            {!locked && (
              <button onClick={regenerate} disabled={!!busy} className="btn-ghost">
                {busy === "regen" ? "Rewriting…" : "Regenerate"}
              </button>
            )}
            <button onClick={copy} className="btn-ghost">{copied ? "Copied!" : "Copy"}</button>
            {!locked && <button onClick={remove} disabled={!!busy} className="btn-ghost ml-auto text-low">Delete</button>}
          </>
        )}
      </div>
      <p className="text-xs text-mute">{new Date(post.created_at).toLocaleDateString()}</p>
    </article>
  );
}
