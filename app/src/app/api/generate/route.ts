// POST /api/generate
//   { platforms?: Platform[], instructions?: string }   -> creates a new batch of drafts
//   { postId: string, instructions?: string }           -> rewrites one existing post
// Runs only on the server. Uses the logged-in user's session, so Row Level Security applies.
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_COUNTS, GenerationError, generatePosts } from "@/lib/ai/generate";
import { canGenerate } from "@/lib/integrations/billing";
import { PLATFORMS, type Client, type Platform, type Post } from "@/lib/types";

export const maxDuration = 300; // seconds; a full weekly pack can take a minute or two

const Body = z.object({
  platforms: z.array(z.enum(PLATFORMS)).min(1).optional(),
  postId: z.uuid().optional(),
  instructions: z.string().trim().max(1000).optional(),
});

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "Please log in again.");

  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return fail(400, "Invalid request.");
  const { postId, instructions } = parsed.data;

  // 1. Load this client's profile (RLS guarantees it's their own row).
  const { data: client } = await supabase.from("clients").select("*").maybeSingle<Client>();
  if (!client) return fail(400, "Please complete your business profile first.");
  if (!canGenerate(client.subscription_status)) return fail(402, "Please choose a plan to start creating content.");

  // 2. Daily limit, to protect the Claude bill.
  const limit = Number(process.env.GENERATE_DAILY_LIMIT ?? 60);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: usage } = await supabase
    .from("generations").select("post_count").gte("created_at", since);
  const usedToday = (usage ?? []).reduce((sum, g) => sum + g.post_count, 0);

  // 3. Work out what to write.
  let existing: Post | null = null;
  let counts: Partial<Record<Platform, number>>;
  if (postId) {
    const { data } = await supabase.from("posts").select("*").eq("id", postId).maybeSingle<Post>();
    if (!data) return fail(404, "Post not found.");
    if (data.status === "published") return fail(400, "Published posts can't be regenerated.");
    existing = data;
    counts = { [data.platform]: 1 };
  } else {
    const platforms = parsed.data.platforms ?? [...PLATFORMS];
    counts = Object.fromEntries(platforms.map((p) => [p, DEFAULT_COUNTS[p]]));
  }
  const requested = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  if (usedToday + requested > limit) {
    return fail(429, `Daily limit reached (${limit} posts per day). Please try again tomorrow.`);
  }

  const { data: recent } = await supabase
    .from("posts").select("platform, content")
    .order("created_at", { ascending: false }).limit(12);

  // 4. Ask Claude.
  let generated;
  try {
    generated = await generatePosts({
      client,
      counts,
      recent: recent ?? [],
      instructions: existing
        ? `Rewrite this ${existing.platform} post with a fresh angle and a new opening line.` +
          (instructions ? ` Also: ${instructions}` : "") +
          `\nThe current version is:\n${existing.content}`
        : instructions,
    });
  } catch (err) {
    console.error("generate failed", err);
    if (err instanceof GenerationError) return fail(502, err.message);
    if (err instanceof Anthropic.RateLimitError) return fail(503, "The AI is busy right now. Please try again in a minute.");
    if (err instanceof Anthropic.AuthenticationError) return fail(500, "The AI key is not set up correctly. Please contact support.");
    if (err instanceof Anthropic.APIError) return fail(502, "The AI service had a problem. Please try again.");
    return fail(500, "Something went wrong. Please try again.");
  }
  if (!generated.length) return fail(502, "The AI didn't return any posts. Please try again.");

  await supabase.from("generations").insert({ client_id: client.id, post_count: generated.length });

  // 5. Save as drafts.
  if (existing) {
    const g = generated[0];
    const { data, error } = await supabase
      .from("posts")
      .update({ content: g.content, title: g.title || null, hashtags: g.hashtags, image_idea: g.image_idea, status: "draft" })
      .eq("id", existing.id).select().single<Post>();
    if (error) return fail(500, "Couldn't save the new version.");
    return NextResponse.json({ posts: [data] });
  }

  const { data, error } = await supabase
    .from("posts")
    .insert(generated.map((g) => ({
      client_id: client.id,
      platform: g.platform,
      status: "draft",
      title: g.title || null,
      content: g.content,
      hashtags: g.hashtags,
      image_idea: g.image_idea,
    })))
    .select();
  if (error) {
    console.error("insert posts failed", error);
    return fail(500, "Couldn't save the new posts.");
  }
  return NextResponse.json({ posts: data });
}
