import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';
import { createApiKey } from '@/lib/flow/api-keys';
import { rateLimit } from '@/lib/flow/rate-limit';
import { notify } from '@/lib/flow/notify';

export const GET = route(async (_req, { session }) => {
  const keys = await prisma.apiKey.findMany({
    where: { userId: session.userId }, orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, prefix: true, lastUsedAt: true, revokedAt: true, createdAt: true },
  });
  return json({ keys });
}, { cookieOnly: true });

export const POST = route(async (req, { session }) => {
  rateLimit('api-key-create', session.userId, 10, 3600);
  const b = await body(req);
  const created = await createApiKey(session.userId, String(b.name ?? ''), session.emailVerified === true);
  await notify(session.userId, 'API key created', `Key "${created.name}" was created.`, '/security');
  return json(created, 201); // the only time the full key is returned
}, { cookieOnly: true });
