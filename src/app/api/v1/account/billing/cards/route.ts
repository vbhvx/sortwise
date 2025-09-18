import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';
import { parseCard } from '@/lib/flow/cards';
import { FlowError } from '@/lib/flow/errors';
import { rateLimit } from '@/lib/flow/rate-limit';

export const POST = route(async (req, { session }) => {
  rateLimit('card-add', session.userId, 10, 3600);
  const b = await body(req);
  const card = parseCard({ number: b.number, expMonth: Number(b.expMonth), expYear: Number(b.expYear) });
  if ('error' in card) throw new FlowError('VALIDATION', card.error);
  const count = await prisma.paymentCard.count({ where: { userId: session.userId } });
  const row = await prisma.paymentCard.create({ data: { userId: session.userId, ...card, isDefault: count === 0 } });
  return json({ card: row }, 201);
}, { cookieOnly: true });
