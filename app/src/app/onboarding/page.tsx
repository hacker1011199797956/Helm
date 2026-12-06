import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import type { Client } from "@/lib/types";
import { ProfileForm } from "./ProfileForm";

export default async function OnboardingPage() {
  const { supabase } = await requireUser();
  const { data: client } = await supabase.from("clients").select("*").maybeSingle<Client>();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="mb-8"><Logo href="/dashboard" /></div>
      <h1 className="text-2xl font-bold">{client ? "Your business profile" : "Tell us about your business"}</h1>
      <p className="mt-1 mb-8 text-mute">
        The more detail you give, the more your posts will sound like you. You can change this any time.
      </p>
      <ProfileForm client={client} />
    </main>
  );
}
