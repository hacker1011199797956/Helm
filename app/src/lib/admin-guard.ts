import "server-only";
import { notFound } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Use at the top of every admin page. Non-admins get a plain 404, so the page
 * doesn't even reveal that it exists. Returns a database connection that can see everything.
 */
export async function requireAdmin() {
  const { user } = await requireUser();
  if (!isAdmin(user)) notFound();
  return { user, db: createAdminClient() };
}
