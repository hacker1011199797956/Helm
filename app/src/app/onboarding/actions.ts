"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const text = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`);
const required = (max: number) => text(max).min(2, "Please fill this in.");

const ProfileSchema = z.object({
  business_name: required(120),
  industry: required(120),
  location: text(160),
  website: text(300),
  brand_voice: required(1000),
  target_audience: required(1500),
  products_services: required(3000),
  goals: required(1500),
  example_posts: text(6000),
});

export type ProfileFormState = { errors?: Record<string, string>; message?: string };

export async function saveProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { errors, message: "Please fix the highlighted fields." };
  }

  const p = parsed.data;
  const { data: existing } = await supabase.from("clients").select("id").maybeSingle();
  const { error } = await supabase.from("clients").upsert({
    id: user.id, // one login = one business; RLS checks this matches the logged-in user
    email: user.email,
    ...p,
    location: p.location || null,
    website: p.website || null,
    example_posts: p.example_posts || null,
  });

  if (error) {
    console.error("saveProfile failed", error);
    return { message: "We couldn't save your profile. Please try again." };
  }

  redirect(existing ? "/dashboard" : "/welcome");
}
