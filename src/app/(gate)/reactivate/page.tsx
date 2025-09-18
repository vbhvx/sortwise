import { redirect } from 'next/navigation';
import { resolveAccount } from '@/lib/auth/session';
import { gateFor } from '@/lib/flow/routes';
import { ReactivateButton } from '@/components/flow/ReactivateButton';

export default async function ReactivatePage() {
  const acct = await resolveAccount();
  if (acct.status !== 'ok') redirect('/sign-in');
  const target = gateFor({ isActive: acct.user.isActive, onboarded: Boolean(acct.user.onboardedAt) }, '/reactivate');
  if (target) redirect(target);
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3 max-w-md mx-auto">
      <h1 className="text-lg font-bold text-slate-900">This account is deactivated</h1>
      <p className="text-sm text-slate-600">Your data is kept and API keys are paused. Reactivate to log in and use Sortwise again.</p>
      <ReactivateButton />
    </div>
  );
}
