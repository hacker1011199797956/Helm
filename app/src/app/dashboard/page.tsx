import { redirect } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { AppHeader } from "@/components/AppHeader";
import type { Client, Post } from "@/lib/types";
import { canGenerate } from "@/lib/integrations/billing";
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

  const params = await searchParams;
  const welcome = params.welcome === "1" || params.subscribed === "1";
  const subscribed = params.subscribed === "1";
  // Right after paying, Stripe's confirmation may arrive a few seconds after the client does.
  const mayGenerate = subscribed || canGenerate(client.subscription_status);

  return (
    <>
      <AppHeader businessName={client.business_name} admin={isAdmin(user)} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Dashboard initialPosts={posts ?? []} welcome={welcome} mayGenerate={mayGenerate} />
      </main>
    </>
  );
}
