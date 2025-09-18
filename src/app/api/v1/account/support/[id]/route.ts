import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';
import { FlowError } from '@/lib/flow/errors';
import { rateLimit } from '@/lib/flow/rate-limit';

async function own(userId: string, id: string) {
  const t = await prisma.supportThread.findFirst({ where: { id, userId } });
  if (!t) throw new FlowError('NOT_FOUND', 'Thread not found.', 404);
  return t;
}

// Reply
export const POST = route(async (req, { session, params }) => {
  rateLimit('support-reply', session.userId, 30, 3600);
  const t = await own(session.userId, params.id);
  if (t.status === 'closed') throw new FlowError('CLOSED', 'Reopen the thread to reply.', 409);
  const b = await body(req);
  const text = String(b.message ?? '').trim().slice(0, 4000);
  if (!text) throw new FlowError('VALIDATION', 'Write a message.');
  await prisma.supportMessage.create({ data: { threadId: t.id, fromUser: true, body: text } });
  await prisma.supportThread.update({ where: { id: t.id }, data: { updatedAt: new Date() } });
  return json({ ok: true }, 201);
}, { cookieOnly: true });

// Close / reopen
export const PATCH = route(async (req, { session, params }) => {
  const t = await own(session.userId, params.id);
  const b = await body(req);
  if (b.status !== 'open' && b.status !== 'closed') throw new FlowError('VALIDATION', 'Status must be open or closed.');
  await prisma.supportThread.update({ where: { id: t.id }, data: { status: b.status } });
  return json({ ok: true });
}, { cookieOnly: true });
