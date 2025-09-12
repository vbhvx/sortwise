import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';
import { getSubscription, planOf } from '@/lib/flow/billing';
import { FlowError } from '@/lib/flow/errors';

export { FlowError };

// Keys are 256-bit random values, stored only as SHA-256 hashes. The full key is shown once.
export const KEY_PREFIX = 'sw_';
export const hashKey = (raw: string) => createHash('sha256').update(raw).digest('hex');

export async function createApiKey(userId: string, name: string, emailVerified: boolean) {
  if (!emailVerified) throw new FlowError('EMAIL_NOT_VERIFIED', 'Verify your email before creating API keys.', 403);
  const clean = name.trim().slice(0, 60);
  if (!clean) throw new FlowError('VALIDATION', 'Give the key a name.');
  const sub = await getSubscription(userId);
  const active = await prisma.apiKey.count({ where: { userId, revokedAt: null } });
  if (active >= planOf(sub.plan).limits.apiKeys) {
    throw new FlowError('PLAN_LIMIT', `Your ${planOf(sub.plan).name} plan allows ${planOf(sub.plan).limits.apiKeys} active API keys. Revoke one or upgrade.`, 402);
  }
  const raw = KEY_PREFIX + randomBytes(32).toString('base64url');
  const row = await prisma.apiKey.create({
    data: { userId, name: clean, prefix: raw.slice(0, 10), keyHash: hashKey(raw) },
  });
  return { id: row.id, name: row.name, prefix: row.prefix, key: raw };
}

export async function revokeApiKey(userId: string, id: string) {
  const res = await prisma.apiKey.updateMany({ where: { id, userId, revokedAt: null }, data: { revokedAt: new Date() } });
  if (res.count === 0) throw new FlowError('NOT_FOUND', 'Key not found.', 404);
}

/** Resolves a Bearer key to its owner, or null when unknown, revoked or the account is inactive. */
export async function authenticateApiKey(raw: string) {
  if (!raw.startsWith(KEY_PREFIX)) return null;
  const key = await prisma.apiKey.findUnique({ where: { keyHash: hashKey(raw) }, include: { user: true } });
  if (!key || key.revokedAt || !key.user.isActive) return null;
  await prisma.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
  return key.user;
}
