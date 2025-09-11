import { headers } from 'next/headers';
import { Role } from '@prisma/client';
import { clerkConfigured } from '@/lib/flow/clerk';
import { authenticateApiKey } from '@/lib/flow/api-keys';
import { provisionUser, type UserWithOrg } from '@/lib/flow/provision';
import { prisma } from '@/lib/db/prisma';

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: Role;
  /** 'clerk' for a browser session, 'apikey' for a Bearer key. Destructive account actions need 'clerk'. */
  via?: 'clerk' | 'apikey';
  emailVerified?: boolean;
}

export type AccountState =
  | { status: 'anonymous' }
  | { status: 'unverified'; email: string | null }
  | { status: 'ok'; user: UserWithOrg; via: 'clerk' | 'apikey'; clerkId: string | null; emailVerified: boolean };

/**
 * Clerk proves who the caller is (or a Bearer API key does); organization, role, onboarding and
 * activation state come from our own database, keyed by the Clerk user id.
 */
export async function resolveAccount(): Promise<AccountState> {
  const bearer = headers().get('authorization');
  if (bearer?.startsWith('Bearer ')) {
    const owner = await authenticateApiKey(bearer.slice(7).trim());
    if (!owner) return { status: 'anonymous' };
    const user = await prisma.user.findUnique({
      where: { id: owner.id },
      include: { memberships: { include: { organization: true } } },
    });
    // A key can only exist for a verified email (checked at creation).
    return user ? { status: 'ok', user, via: 'apikey', clerkId: user.clerkId, emailVerified: true } : { status: 'anonymous' };
  }

  if (!clerkConfigured()) return { status: 'anonymous' };
  const { auth, currentUser } = await import('@clerk/nextjs/server');
  const { userId } = await auth();
  if (!userId) return { status: 'anonymous' };

  const clerkUser = await currentUser();
  const primary = clerkUser?.primaryEmailAddress;
  if (!clerkUser || !primary) return { status: 'unverified', email: null };
  if (primary.verification?.status !== 'verified') return { status: 'unverified', email: primary.emailAddress };

  const user = await provisionUser({
    clerkId: userId,
    email: primary.emailAddress,
    name: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') || clerkUser.username,
  });
  return { status: 'ok', user, via: 'clerk', clerkId: userId, emailVerified: true };
}

/** API/session for active members only. Deactivated accounts and their API keys get null. */
export async function getSession(): Promise<AuthSession | null> {
  const acct = await resolveAccount();
  if (acct.status !== 'ok') return null;
  const { user } = acct;
  if (!user.isActive || user.memberships.length === 0) return null;
  const m = user.memberships[0];
  return {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationId: m.organizationId,
    organizationName: m.organization.name,
    role: m.role,
    via: acct.via,
    emailVerified: acct.emailVerified,
  };
}
