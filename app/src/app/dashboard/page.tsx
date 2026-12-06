import { redirect } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { AppHeader } from "@/components/AppHeader";
import type { Client, Post } from "@/lib/types";
import { Dashboard } from "./Dashboard";

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { supabase, user } = await requireUser();
  const { data: client } = await supabase.from("clients").select("*").maybeSingle<Client>();
  if (!client) redirect("/onboarding");

  const { data: posts } = await supabase
    .from("posts").select("*")
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<Post[]>();

  const welcome = (await searchParams).welcome === "1";

  return (
    <>
      <AppHeader businessName={client.business_name} admin={isAdmin(user)} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Dashboard initialPosts={posts ?? []} welcome={welcome} />
      </main>
    </>
  );
}
