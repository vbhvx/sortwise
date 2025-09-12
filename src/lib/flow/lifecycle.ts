import { prisma } from '@/lib/db/prisma';
import { FlowError } from '@/lib/flow/errors';
import { deleteClerkUser, revokeClerkSessions } from '@/lib/flow/clerk';

/**
 * Clerk owns the password, so destructive actions use a typed confirmation here plus Clerk
 * re-authentication in the API route (see src/lib/flow/reverify.ts).
 */
export function assertConfirmation(kind: 'deactivate' | 'delete', typed: unknown, email: string) {
  const expected = kind === 'deactivate' ? 'DEACTIVATE' : email.toLowerCase();
  if (typeof typed !== 'string' || typed.trim().toLowerCase() !== expected.toLowerCase()) {
    throw new FlowError('CONFIRMATION', kind === 'deactivate' ? 'Type DEACTIVATE to confirm.' : 'Type your account email to confirm.', 400);
  }
}

export async function deactivateAccount(userId: string) {
  const user = await prisma.user.update({ where: { id: userId }, data: { isActive: false, deactivatedAt: new Date() } });
  // API keys stop because getSession rejects inactive owners; data is kept.
  const m = await prisma.organizationMembership.findFirst({ where: { userId } });
  if (m) {
    await prisma.auditEvent.create({
      data: { organizationId: m.organizationId, actorId: userId, actorEmail: user.email, action: 'ACCOUNT_DEACTIVATED', entityType: 'User', entityId: userId },
    });
  }
  const signedOut = user.clerkId ? await revokeClerkSessions(user.clerkId) : false;
  return { signedOutEverywhere: signedOut };
}

export async function reactivateAccount(userId: string) {
  const user = await prisma.user.update({ where: { id: userId }, data: { isActive: true, deactivatedAt: null } });
  const m = await prisma.organizationMembership.findFirst({ where: { userId } });
  if (m) {
    await prisma.auditEvent.create({
      data: { organizationId: m.organizationId, actorId: userId, actorEmail: user.email, action: 'ACCOUNT_REACTIVATED', entityType: 'User', entityId: userId },
    });
  }
}

export interface DeleteResult { clerkDeleted: boolean; organizationsDeleted: number }

/**
 * Permanently removes the user and their app data. Organizations where the user is the only member are
 * deleted with everything in them. In shared organizations the user's work must be reassigned first.
 * The Clerk user is deleted inside the transaction, so a Clerk failure rolls the database back.
 */
export async function deleteAccount(
  userId: string,
  deps: { deleteClerk?: (clerkId: string) => Promise<boolean> } = {},
): Promise<DeleteResult> {
  const deleteClerk = deps.deleteClerk ?? deleteClerkUser;
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { memberships: true } });
  if (!user) throw new FlowError('NOT_FOUND', 'Account not found.', 404);

  const soleOrgs: string[] = [];
  for (const m of user.memberships) {
    const others = await prisma.organizationMembership.count({ where: { organizationId: m.organizationId, userId: { not: userId } } });
    if (others === 0) soleOrgs.push(m.organizationId);
  }
  const shared = user.memberships.map((m) => m.organizationId).filter((o) => !soleOrgs.includes(o));
  if (shared.length) {
    const [inv, tasks, capas, approvals] = await Promise.all([
      prisma.investigation.count({ where: { organizationId: { in: shared }, leadInvestigatorId: userId } }),
      prisma.investigationTask.count({ where: { assignedToId: userId, investigation: { organizationId: { in: shared } } } }),
      prisma.capa.count({ where: { organizationId: { in: shared }, leadOwnerId: userId } }),
      prisma.approvalRecord.count({ where: { organizationId: { in: shared }, approverId: userId } }),
    ]);
    if (inv + tasks + capas + approvals > 0) {
      throw new FlowError(
        'REASSIGN_REQUIRED',
        'You still lead investigations or CAPAs, hold tasks, or signed approvals in an organization with other members. Those records must be kept for the audit trail, so ask an administrator to reassign them before deleting your account.',
        409,
      );
    }
  }

  let clerkDeleted = false;
  await prisma.$transaction(
    async (tx) => {
      if (soleOrgs.length) await tx.organization.deleteMany({ where: { id: { in: soleOrgs } } });
      await tx.user.delete({ where: { id: userId } }); // cascades keys, subscription, cards, invoices, notifications, support
      if (user.clerkId) clerkDeleted = await deleteClerk(user.clerkId);
    },
    { timeout: 30_000, maxWait: 10_000 },
  ).catch((e) => {
    if (e instanceof FlowError) throw e;
    if (user.clerkId && !clerkDeleted) {
      console.error('[delete-account] failed', e);
      throw new FlowError('DELETE_FAILED', 'The account could not be deleted. Nothing was removed; try again.', 502);
    }
    throw e;
  });
  return { clerkDeleted, organizationsDeleted: soleOrgs.length };
}
