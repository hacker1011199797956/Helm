"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    router.replace("/dashboard");
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <form onSubmit={onSubmit} className="card space-y-3">
          <h1 className="text-xl font-bold">Choose a new password</h1>
          <input type="password" required minLength={8} className="input" value={password}
            autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="text-sm text-low">{error}</p>}
          <button disabled={busy} className="btn-primary w-full">Save password</button>
        </form>
      </div>
    </main>
  );
}
