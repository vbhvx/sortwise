import { SignIn } from '@clerk/nextjs';
import { clerkConfigured } from '@/lib/flow/clerk';
import { AuthShell, SetupNotice } from '@/components/flow/AuthShell';

// Clerk hosts the credential flow: password, email codes, OAuth, 2FA and password recovery.
// A deactivated account signs in here and is offered "Reactivate" on /reactivate.
export default function Page() {
  return (
    <AuthShell>
      {clerkConfigured() ? <SignIn signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" /> : <SetupNotice />}
    </AuthShell>
  );
}
