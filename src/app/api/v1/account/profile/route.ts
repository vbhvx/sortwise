import { prisma } from '@/lib/db/prisma';
import { route, body, json } from '@/lib/flow/api';
import { FlowError } from '@/lib/flow/errors';
import { readPrefs, validatePrefs } from '@/lib/flow/onboarding';

export const GET = route(async (_req, { session }) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  return json({
    fullName: user.fullName, email: user.email, title: user.title, department: user.department,
    organizationName: session.organizationName, role: session.role, createdAt: user.createdAt,
    prefs: readPrefs(user.prefs),
  });
});

export const PATCH = route(async (req, { session }) => {
  const b = await body(req);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const data: Record<string, unknown> = {};
  if (b.fullName !== undefined) {
    const n = String(b.fullName).trim().slice(0, 120);
    if (!n) throw new FlowError('VALIDATION', 'Name cannot be empty.');
    data.fullName = n;
  }
  if (b.title !== undefined) data.title = String(b.title).trim().slice(0, 80) || null;
  if (b.department !== undefined) data.department = String(b.department).trim().slice(0, 80) || null;
  if (b.prefs !== undefined) data.prefs = validatePrefs(b.prefs, readPrefs(user.prefs));
  await prisma.user.update({ where: { id: session.userId }, data });
  return json({ ok: true });
}, { cookieOnly: true });
