import Link from 'next/link';
import { redirect } from 'next/navigation';
import { resolveAccount } from '@/lib/auth/session';
import { VerifyEmailNotice } from '@/components/flow/VerifyEmailNotice';

export const dynamic = 'force-dynamic';

// Pages a signed-in user must pass through before the app: onboarding and reactivation.
// Each page applies gateFor() so finished users are sent on to the dashboard.
export default async function GateLayout({ children }: { children: React.ReactNode }) {
  const acct = await resolveAccount();
  if (acct.status === 'anonymous') redirect('/sign-in');
  if (acct.status === 'unverified') return <VerifyEmailNotice email={acct.email} />;
  return (
    <>
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-700 to-brand-500 flex items-center justify-center text-white text-sm">SW</span>
            Sortwise
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">{children}</main>
    </>
  );
}
