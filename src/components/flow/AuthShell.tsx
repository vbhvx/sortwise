import Link from 'next/link';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center py-10 gap-4 px-4">
      <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 text-lg">
        <span className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-700 to-brand-500 flex items-center justify-center text-white text-sm">SW</span>
        Sortwise
      </Link>
      {children}
      <nav className="text-xs text-slate-500 flex gap-4"><Link href="/pricing">Pricing</Link><Link href="/docs">Docs</Link><Link href="/contact">Contact</Link></nav>
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="max-w-md bg-white border border-amber-200 rounded-xl p-5 text-sm text-slate-700 space-y-2">
      <p className="font-semibold text-slate-900">Sign-in is not configured on this server.</p>
      <p>Sortwise uses Clerk for sign up, login, email verification, OAuth, two-factor and password recovery. Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY and restart. See docs/USER_FLOW.md.</p>
    </div>
  );
}
