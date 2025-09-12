import { prisma } from '@/lib/db/prisma';
import { PERIOD_DAYS, PLANS, isPlanId, planOf, type PlanId } from '@/lib/flow/plans';
import { FlowError } from '@/lib/flow/errors';
import { notify } from '@/lib/flow/notify';

export { planOf };
const DAY = 86_400_000;

/** Returns the user's subscription, creating a Free one on first use and rolling the period forward. */
export async function getSubscription(userId: string) {
  let sub = await prisma.subscription.findUnique({ where: { userId } });
  const now = new Date();
  if (!sub) {
    sub = await prisma.subscription.upsert({
      where: { userId },
      update: {},
      create: { userId, plan: 'free', periodEnd: new Date(now.getTime() + PERIOD_DAYS * DAY) },
    });
  }
  if (sub.periodEnd <= now) {
    if (sub.cancelAtPeriodEnd && sub.plan !== 'free') {
      sub = await prisma.subscription.update({
        where: { userId },
        data: { plan: 'free', cancelAtPeriodEnd: false, periodStart: now, periodEnd: new Date(now.getTime() + PERIOD_DAYS * DAY) },
      });
      await notify(userId, 'Subscription ended', 'Your plan was cancelled at period end. You are on Free.', '/billing');
    } else {
      sub = await prisma.subscription.update({
        where: { userId },
        data: { periodStart: now, periodEnd: new Date(now.getTime() + PERIOD_DAYS * DAY) },
      });
      if (sub.plan !== 'free') await issueInvoice(userId, sub.plan as PlanId, `${planOf(sub.plan).name} plan renewal (simulated)`);
    }
  }
  return sub;
}

async function issueInvoice(userId: string, plan: PlanId, description: string) {
  const count = await prisma.invoice.count({ where: { userId } });
  const number = `SW-${new Date().getFullYear()}-${userId.slice(0, 6).toUpperCase()}-${String(count + 1).padStart(4, '0')}`;
  return prisma.invoice.create({
    data: { userId, number, plan, description, amountCents: PLANS[plan].priceCents },
  });
}

export async function changePlan(userId: string, target: string) {
  if (!isPlanId(target)) throw new FlowError('VALIDATION', 'Unknown plan.');
  const sub = await getSubscription(userId);
  if (sub.plan === target && !sub.cancelAtPeriodEnd) throw new FlowError('NO_CHANGE', 'You are already on this plan.');
  if (target !== 'free') {
    const card = await prisma.paymentCard.count({ where: { userId } });
    if (card === 0) throw new FlowError('CARD_REQUIRED', 'Add a payment card (simulated) before choosing a paid plan.', 402);
  }
  const now = new Date();
  const direction = PLANS[target].priceCents > planOf(sub.plan).priceCents ? 'Upgrade' : 'Change';
  const updated = await prisma.subscription.update({
    where: { userId },
    data: { plan: target, status: 'active', cancelAtPeriodEnd: false, periodStart: now, periodEnd: new Date(now.getTime() + PERIOD_DAYS * DAY) },
  });
  if (target !== 'free') await issueInvoice(userId, target, `${PLANS[target].name} plan (simulated)`);
  await notify(userId, `Plan changed to ${PLANS[target].name}`, `${direction} applied. Billing is simulated; no money moved.`, '/billing');
  return updated;
}

export async function setCancelAtPeriodEnd(userId: string, cancel: boolean) {
  const sub = await getSubscription(userId);
  if (sub.plan === 'free') throw new FlowError('NO_CHANGE', 'The Free plan has nothing to cancel.');
  return prisma.subscription.update({ where: { userId }, data: { cancelAtPeriodEnd: cancel } });
}
