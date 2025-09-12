import { prisma } from '@/lib/db/prisma';

/** In-app notification; failures never break the calling action. */
export async function notify(userId: string, title: string, body?: string, href?: string) {
  try {
    await prisma.notification.create({ data: { userId, title, body: body ?? null, href: href ?? null } });
  } catch (e) {
    console.error('[notify] failed', e);
  }
}
