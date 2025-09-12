import { prisma } from '@/lib/db/prisma';
import { getSubscription } from '@/lib/flow/billing';
import { planOf } from '@/lib/flow/plans';
import { FlowError } from '@/lib/flow/errors';

export async function getUsage(userId: string, organizationId: string) {
  const sub = await getSubscription(userId);
  const plan = planOf(sub.plan);
  const [complaints, aiRuns, apiKeys] = await Promise.all([
    prisma.complaint.count({ where: { organizationId, createdAt: { gte: sub.periodStart } } }),
    prisma.aiAnalysisRun.count({ where: { organizationId, createdAt: { gte: sub.periodStart } } }),
    prisma.apiKey.count({ where: { userId, revokedAt: null } }),
  ]);
  return {
    sub, plan,
    meters: [
      { key: 'complaints', label: 'Complaints this period', used: complaints, limit: plan.limits.complaintsPerPeriod },
      { key: 'ai', label: 'AI analysis runs this period', used: aiRuns, limit: plan.limits.aiRunsPerPeriod },
      { key: 'keys', label: 'Active API keys', used: apiKeys, limit: plan.limits.apiKeys },
    ],
  };
}

/** Throws a 402 FlowError when the plan's complaint allowance for the period is used up. */
export async function assertComplaintAllowance(userId: string, organizationId: string, adding = 1) {
  const u = await getUsage(userId, organizationId);
  const m = u.meters[0];
  if (m.used + adding > m.limit) {
    throw new FlowError('PLAN_LIMIT', `Your ${u.plan.name} plan allows ${m.limit} complaints per period. Upgrade in Billing to log more.`, 402);
  }
}
