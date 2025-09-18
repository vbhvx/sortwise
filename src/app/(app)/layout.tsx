import { redirect } from 'next/navigation';
import { Navbar } from '@/components/navigation/Navbar';
import { resolveAccount } from '@/lib/auth/session';
import { gateFor } from '@/lib/flow/routes';
import { VerifyEmailNotice } from '@/components/flow/VerifyEmailNotice';

export const dynamic = 'force-dynamic';

// Signed-in app shell. Rules enforced here (they need the database): unverified email -> notice,
// deactivated -> /reactivate, onboarding unfinished -> /onboarding.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const acct = await resolveAccount();
  if (acct.status === 'anonymous') redirect('/sign-in');
  if (acct.status === 'unverified') return <VerifyEmailNotice email={acct.email} />;

  const target = gateFor({ isActive: acct.user.isActive, onboarded: Boolean(acct.user.onboardedAt) }, '/app');
  if (target) redirect(target);

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-700">Sortwise Quality Intelligence</span> · Auditable lifecycle management for medical devices & pharmaceuticals
          </div>
          <div className="flex items-center space-x-4 text-[11px] text-slate-400">
            <a href="/help" className="hover:text-slate-600">Help</a>
            <span>FDA QMSR 21 CFR 820</span>
            <span>ISO 13485:2016</span>
            <span>21 CFR Part 11 Audit Trail</span>
          </div>
        </div>
      </footer>
    </>
  );
}
