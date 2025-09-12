import { randomBytes } from 'node:crypto';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';

const include = { memberships: { include: { organization: true } } } satisfies Prisma.UserInclude;
export type UserWithOrg = Prisma.UserGetPayload<{ include: typeof include }>;

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'org';

/**
 * Maps a Clerk identity to our own User row, keyed by the Clerk user id.
 * Pre-existing (seeded) users are linked by verified email on first login.
 * A brand new identity gets its own Organization (administrator) and a Free subscription.
 */
export async function provisionUser(identity: { clerkId: string; email: string; name?: string | null }): Promise<UserWithOrg> {
  const email = identity.email.toLowerCase();

  const byClerk = await prisma.user.findUnique({ where: { clerkId: identity.clerkId }, include });
  if (byClerk) {
    if (byClerk.email !== email) {
      const taken = await prisma.user.findUnique({ where: { email } });
      if (!taken) return prisma.user.update({ where: { id: byClerk.id }, data: { email }, include });
    }
    return byClerk;
  }

  const byEmail = await prisma.user.findUnique({ where: { email }, include });
  if (byEmail) {
    if (byEmail.clerkId) return byEmail; // already bound to another identity: never re-bind
    return prisma.user.update({ where: { id: byEmail.id }, data: { clerkId: identity.clerkId }, include });
  }

  const fullName = identity.name?.trim() || email.split('@')[0];
  try {
    return await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: `${fullName}'s organization`, slug: `${slugify(email.split('@')[0])}-${randomBytes(3).toString('hex')}` },
      });
      const user = await tx.user.create({
        data: { email, fullName, clerkId: identity.clerkId, passwordHash: null },
      });
      await tx.organizationMembership.create({ data: { organizationId: org.id, userId: user.id, role: Role.ADMINISTRATOR } });
      await tx.subscription.create({ data: { userId: user.id, plan: 'free', periodEnd: new Date(Date.now() + 30 * 86_400_000) } });
      await tx.notification.create({
        data: { userId: user.id, title: 'Welcome to Sortwise', body: 'Finish the four onboarding steps to start logging complaints.', href: '/dashboard' },
      });
      return tx.user.findUniqueOrThrow({ where: { id: user.id }, include });
    });
  } catch (e) {
    // Two concurrent first requests: the unique constraint makes the loser read the winner's row.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      const again = await prisma.user.findUnique({ where: { clerkId: identity.clerkId }, include });
      if (again) return again;
    }
    throw e;
  }
}
