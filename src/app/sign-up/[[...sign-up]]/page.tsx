import { SignUp } from '@clerk/nextjs';
import { clerkConfigured } from '@/lib/flow/clerk';
import { AuthShell, SetupNotice } from '@/components/flow/AuthShell';
import { PlanBanner } from '@/components/flow/PlanBanner';
import { isPlanId } from '@/lib/flow/plans';

export default function Page({ searchParams }: { searchParams: { plan?: string } }) {
  const plan = isPlanId(searchParams.plan) ? searchParams.plan : null;
  return (
    <AuthShell>
      {plan && <PlanBanner plan={plan} />}
      {clerkConfigured() ? <SignUp signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" /> : <SetupNotice />}
    </AuthShell>
  );
}
