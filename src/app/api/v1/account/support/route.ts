import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';
import { FlowError } from '@/lib/flow/errors';
import { rateLimit } from '@/lib/flow/rate-limit';
import { notify } from '@/lib/flow/notify';

export const GET = route(async (_req, { session }) => {
  const threads = await prisma.supportThread.findMany({
    where: { userId: session.userId }, orderBy: { updatedAt: 'desc' },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });
  return json({ threads });
}, { cookieOnly: true });

export const POST = route(async (req, { session }) => {
  rateLimit('support-new', session.userId, 10, 3600);
  const b = await body(req);
  const subject = String(b.subject ?? '').trim().slice(0, 140);
  const text = String(b.message ?? '').trim().slice(0, 4000);
  if (!subject || !text) throw new FlowError('VALIDATION', 'Subject and message are required.');
  const thread = await prisma.supportThread.create({
    data: {
      userId: session.userId, subject,
      messages: {
        create: [
          { fromUser: true, body: text },
          { fromUser: false, body: 'Thanks, your request is recorded. This is an automated acknowledgement; there is no live support desk in this build.' },
        ],
      },
    },
  });
  await notify(session.userId, 'Support request received', subject, '/messages');
  return json({ id: thread.id }, 201);
}, { cookieOnly: true });
