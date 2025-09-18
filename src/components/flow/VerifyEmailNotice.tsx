import Link from 'next/link';

/** Shown when Clerk reports the primary email as unverified. Clerk sends and checks the code. */
export function VerifyEmailNotice({ email }: { email: string | null }) {
  return (
    <main className="flex-1 max-w-lg w-full mx-auto px-4 py-16">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
        <h1 className="text-lg font-bold text-slate-900">Verify your email to continue</h1>
        <p className="text-sm text-slate-600">
          {email ? <>We need to confirm <strong>{email}</strong> before opening your workspace.</> : 'We need a verified email address before opening your workspace.'}{' '}
          Verification is handled by Clerk: finish the code or link step on the sign-in page, then come back.
        </p>
        <Link href="/sign-in" className="inline-block px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white min-h-[40px]">Go to sign in</Link>
      </div>
    </main>
  );
}
