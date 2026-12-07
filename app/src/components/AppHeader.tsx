import Link from "next/link";
import { Logo } from "./Logo";

export function AppHeader({ businessName, admin }: { businessName?: string; admin?: boolean }) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-3">
        <Logo href="/dashboard" />
        {businessName && <span className="hidden truncate text-sm text-mute sm:inline">{businessName}</span>}
        <nav className="ml-auto flex items-center gap-1 text-sm">
          <Link href="/dashboard" className="rounded-lg px-3 py-1.5 hover:bg-soft">Posts</Link>
          <Link href="/onboarding" className="rounded-lg px-3 py-1.5 hover:bg-soft">Profile</Link>
          <Link href="/plans" className="rounded-lg px-3 py-1.5 hover:bg-soft">Plan</Link>
          {admin && <Link href="/admin" className="rounded-lg px-3 py-1.5 hover:bg-soft">Admin</Link>}
          <form action="/auth/signout" method="post">
            <button className="rounded-lg px-3 py-1.5 text-mute hover:bg-soft">Log out</button>
          </form>
        </nav>
      </div>
    </header>
  );
}
