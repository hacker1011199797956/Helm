"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card">
          <h1 className="mb-4 text-xl font-bold">Reset your password</h1>
          {sent ? (
            <p className="text-sm">If that email has an account, a reset link is on its way.</p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3">
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" required className="input" value={email}
                onChange={(e) => setEmail(e.target.value)} />
              {error && <p className="text-sm text-low">{error}</p>}
              <button disabled={busy} className="btn-primary w-full">Send reset link</button>
            </form>
          )}
          <Link href="/login" className="mt-4 block text-sm underline">Back to log in</Link>
        </div>
      </div>
    </main>
  );
}
