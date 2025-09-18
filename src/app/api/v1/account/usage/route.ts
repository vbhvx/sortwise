import { route, json } from '@/lib/flow/api';
import { getUsage } from '@/lib/flow/usage';
import { getChecklist } from '@/lib/flow/onboarding';

export const GET = route(async (_req, { session }) => {
  const [usage, checklist] = await Promise.all([
    getUsage(session.userId, session.organizationId),
    getChecklist(session.userId, session.organizationId),
  ]);
  return json({ plan: usage.plan, meters: usage.meters, periodEnd: usage.sub.periodEnd, checklist });
});
