import { redirect } from 'next/navigation';
import { resolveAccount } from '@/lib/auth/session';
import { gateFor } from '@/lib/flow/routes';
import { readPrefs, getChecklist, STANDARDS, REGIONS, type OrgSettings } from '@/lib/flow/onboarding';
import { OnboardingWizard } from '@/components/flow/OnboardingWizard';

export default async function OnboardingPage() {
  const acct = await resolveAccount();
  if (acct.status !== 'ok') redirect('/sign-in');
  const { user } = acct;
  const target = gateFor({ isActive: user.isActive, onboarded: Boolean(user.onboardedAt) }, '/onboarding');
  if (target) redirect(target);

  const org = user.memberships[0].organization;
  const settings = (org.settings as OrgSettings) ?? {};
  const checklist = await getChecklist(user.id, org.id);
  return (
    <OnboardingWizard
      initialStep={Math.min(user.onboardingStep + 1, 4)}
      standards={[...STANDARDS]}
      regions={[...REGIONS]}
      initial={{
        fullName: user.fullName, title: user.title ?? '', department: user.department ?? '', organizationName: org.name,
        prefs: readPrefs(user.prefs),
        industry: org.industry, region: settings.region ?? 'US',
        defaultDueDays: settings.defaultDueDays ?? 30, safetyCriticalHours: settings.safetyCriticalHours ?? 24,
      }}
      checklist={checklist}
    />
  );
}
