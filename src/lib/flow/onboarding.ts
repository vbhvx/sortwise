import { prisma } from '@/lib/db/prisma';
import { FlowError } from '@/lib/flow/errors';
import { notify } from '@/lib/flow/notify';

export const STANDARDS = [
  'FDA QMSR (21 CFR 820)', '21 CFR 211.198 (drug complaints)', 'ISO 13485:2016', 'EU MDR (2017/745)', '21 CFR Part 11 (audit trail)', 'ISO 9001',
] as const;
export const REGIONS = ['US', 'EU', 'UK', 'Other'] as const;
export const THEMES = ['light', 'dark', 'system'] as const;

export interface Prefs {
  standards: string[];
  theme: (typeof THEMES)[number];
  language: string;
  timezone: string;
  notifications: { critical: boolean; overdue: boolean; capaDue: boolean; digest: boolean };
}

export const DEFAULT_PREFS: Prefs = {
  standards: [], theme: 'light', language: 'en', timezone: 'UTC',
  notifications: { critical: true, overdue: true, capaDue: true, digest: false },
};

export const readPrefs = (raw: unknown): Prefs => {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Prefs>;
  return { ...DEFAULT_PREFS, ...p, notifications: { ...DEFAULT_PREFS.notifications, ...(p.notifications ?? {}) } };
};

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function validatePrefs(input: any, base: Prefs): Prefs {
  const theme = THEMES.includes(input?.theme) ? input.theme : base.theme;
  const standards = Array.isArray(input?.standards)
    ? input.standards.filter((s: unknown): s is string => typeof s === 'string' && (STANDARDS as readonly string[]).includes(s))
    : base.standards;
  const n = input?.notifications ?? {};
  return {
    standards, theme,
    language: str(input?.language, 10) || base.language,
    timezone: str(input?.timezone, 60) || base.timezone,
    notifications: {
      critical: bool(n.critical, base.notifications.critical),
      overdue: bool(n.overdue, base.notifications.overdue),
      capaDue: bool(n.capaDue, base.notifications.capaDue),
      digest: bool(n.digest, base.notifications.digest),
    },
  };
}

export interface OrgSettings { region?: string; defaultDueDays?: number; safetyCriticalHours?: number; [k: string]: unknown }

export async function saveOnboardingStep(userId: string, organizationId: string, step: number, data: any) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.onboardedAt) throw new FlowError('ALREADY_DONE', 'Onboarding is already finished.', 409);
  if (!Number.isInteger(step) || step < 1 || step > 3) throw new FlowError('VALIDATION', 'Unknown onboarding step.');
  if (step > user.onboardingStep + 1) throw new FlowError('ORDER', 'Complete the earlier steps first.', 409);

  if (step === 1) {
    const fullName = str(data?.fullName, 120);
    const orgName = str(data?.organizationName, 120);
    if (!fullName || !orgName) throw new FlowError('VALIDATION', 'Name and organization are required.');
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { fullName, title: str(data?.title, 80) || null, department: str(data?.department, 80) || null },
      }),
      prisma.organization.update({ where: { id: organizationId }, data: { name: orgName } }),
    ]);
  } else if (step === 2) {
    const prefs = validatePrefs(data, readPrefs(user.prefs));
    if (prefs.standards.length === 0) throw new FlowError('VALIDATION', 'Pick at least one standard you work to.');
    await prisma.user.update({ where: { id: userId }, data: { prefs: prefs as any } });
  } else {
    const region = str(data?.region, 20);
    const industry = str(data?.industry, 120);
    const dueDays = Number(data?.defaultDueDays);
    const hours = Number(data?.safetyCriticalHours);
    if (!(REGIONS as readonly string[]).includes(region)) throw new FlowError('VALIDATION', 'Choose a region.');
    if (!industry) throw new FlowError('VALIDATION', 'Choose an industry.');
    if (!Number.isInteger(dueDays) || dueDays < 1 || dueDays > 365) throw new FlowError('VALIDATION', 'Complaint due days must be 1 to 365.');
    if (!Number.isInteger(hours) || hours < 1 || hours > 720) throw new FlowError('VALIDATION', 'Safety-critical window must be 1 to 720 hours.');
    const org = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId } });
    const settings = { ...((org.settings as OrgSettings) ?? {}), region, defaultDueDays: dueDays, safetyCriticalHours: hours };
    await prisma.organization.update({ where: { id: organizationId }, data: { industry, settings: settings as any } });
  }
  await prisma.user.update({ where: { id: userId }, data: { onboardingStep: Math.max(user.onboardingStep, step) } });
}

export async function finishOnboarding(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.onboardedAt) return user;
  if (user.onboardingStep < 3) throw new FlowError('INCOMPLETE', 'Finish steps 1 to 3 before launching.', 409);
  const done = await prisma.user.update({ where: { id: userId }, data: { onboardedAt: new Date(), onboardingStep: 4 } });
  await notify(userId, 'Onboarding complete', 'Log your first complaint to see triage and the audit trail.', '/complaints/new');
  return done;
}

export interface ChecklistItem { key: string; label: string; done: boolean; href: string }

/** The launch checklist (step 4 and the dashboard card); every item is derived from real data. */
export async function getChecklist(userId: string, organizationId: string): Promise<ChecklistItem[]> {
  const [user, complaints, triaged, investigations, keys] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.complaint.count({ where: { organizationId } }),
    prisma.riskAssessment.count({ where: { complaint: { organizationId } } }),
    prisma.investigation.count({ where: { organizationId } }),
    prisma.apiKey.count({ where: { userId, revokedAt: null } }),
  ]);
  return [
    { key: 'profile', label: 'Set up your profile and organization', done: user.onboardingStep >= 1, href: '/account' },
    { key: 'email', label: 'Verify your email (handled by Clerk)', done: true, href: '/security' },
    { key: 'complaint', label: 'Log your first complaint', done: complaints > 0, href: '/complaints/new' },
    { key: 'triage', label: 'Review a risk-based triage result', done: triaged > 0, href: '/complaints' },
    { key: 'investigation', label: 'Open an investigation', done: investigations > 0, href: '/investigations' },
    { key: 'apikey', label: 'Create an API key for intake integrations', done: keys > 0, href: '/security' },
  ];
}
