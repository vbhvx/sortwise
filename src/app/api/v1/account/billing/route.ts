import { prisma } from '@/lib/db/prisma';
import { route, json } from '@/lib/flow/api';
import { getUsage } from '@/lib/flow/usage';
import { PLANS, PLAN_ORDER } from '@/lib/flow/plans';

export const GET = route(async (_req, { session }) => {
  const usage = await getUsage(session.userId, session.organizationId);
  const [cards, invoices] = await Promise.all([
    prisma.paymentCard.findMany({ where: { userId: session.userId }, orderBy: { createdAt: 'desc' } }),
    prisma.invoice.findMany({ where: { userId: session.userId }, orderBy: { issuedAt: 'desc' }, take: 50 }),
  ]);
  return json({
    simulated: true,
    subscription: usage.sub, plan: usage.plan, meters: usage.meters,
    plans: PLAN_ORDER.map((id) => PLANS[id]), cards, invoices,
  });
}, { cookieOnly: true });
