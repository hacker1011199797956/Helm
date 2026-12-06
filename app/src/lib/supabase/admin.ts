// ADMIN Supabase connection. Uses the SECRET key, which BYPASSES Row Level Security.
// "server-only" makes the build fail if this file is ever imported into browser code.
// Only use it after checking isAdmin().
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
