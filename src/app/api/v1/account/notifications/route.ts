import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';

export const GET = route(async (_req, { session }) => {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId: session.userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.notification.count({ where: { userId: session.userId, readAt: null } }),
  ]);
  return json({ notifications: items, unread });
});

export const POST = route(async (req, { session }) => {
  const b = await body(req);
  await prisma.notification.updateMany({
    where: { userId: session.userId, readAt: null, ...(b.id ? { id: String(b.id) } : {}) },
    data: { readAt: new Date() },
  });
  return json({ ok: true });
}, { cookieOnly: true });
