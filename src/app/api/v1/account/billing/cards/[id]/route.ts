import { prisma } from '@/lib/db/prisma';
import { route, json } from '@/lib/flow/api';
import { FlowError } from '@/lib/flow/errors';
import { getSubscription } from '@/lib/flow/billing';

export const DELETE = route(async (_req, { session, params }) => {
  const sub = await getSubscription(session.userId);
  const count = await prisma.paymentCard.count({ where: { userId: session.userId } });
  if (sub.plan !== 'free' && count <= 1) throw new FlowError('CARD_REQUIRED', 'Switch to Free before removing your only card.', 409);
  const res = await prisma.paymentCard.deleteMany({ where: { id: params.id, userId: session.userId } });
  if (res.count === 0) throw new FlowError('NOT_FOUND', 'Card not found.', 404);
  const first = await prisma.paymentCard.findFirst({ where: { userId: session.userId }, orderBy: { createdAt: 'asc' } });
  if (first && !(await prisma.paymentCard.count({ where: { userId: session.userId, isDefault: true } }))) {
    await prisma.paymentCard.update({ where: { id: first.id }, data: { isDefault: true } });
  }
  return json({ ok: true });
}, { cookieOnly: true });
