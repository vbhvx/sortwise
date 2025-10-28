import { describe, it, expect, afterAll } from 'vitest';
import { prisma } from '@/lib/db/prisma';
import { provisionUser } from '@/lib/flow/provision';
import { saveOnboardingStep, finishOnboarding, getChecklist } from '@/lib/flow/onboarding';
import { changePlan, getSubscription, setCancelAtPeriodEnd } from '@/lib/flow/billing';
import { createApiKey, revokeApiKey, authenticateApiKey } from '@/lib/flow/api-keys';
import { deactivateAccount, reactivateAccount, deleteAccount } from '@/lib/flow/lifecycle';
import { assertComplaintAllowance, getUsage } from '@/lib/flow/usage';
import { FlowError } from '@/lib/flow/errors';
import { Role } from '@prisma/client';

const tag = `flowtest-${Date.now()}`;
const emails: string[] = [];
const mk = async (name: string) => {
  const email = `${tag}-${name}@example.test`;
  emails.push(email);
  const user = await provisionUser({ clerkId: `clerk_${tag}_${name}`, email, name });
  return { user, orgId: user.memberships[0].organizationId };
};

afterAll(async () => {
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, include: { memberships: true } });
  for (const u of users) {
    await prisma.organization.deleteMany({ where: { id: { in: u.memberships.map((m) => m.organizationId) }, memberships: { every: { userId: u.id } } } });
    await prisma.user.deleteMany({ where: { id: u.id } });
  }
});

describe('provisioning from a Clerk identity', () => {
  it('creates user, organization (administrator) and Free subscription once', async () => {
    const { user, orgId } = await mk('prov');
    expect(user.clerkId).toBe(`clerk_${tag}_prov`);
    expect(user.memberships[0].role).toBe(Role.ADMINISTRATOR);
    expect(user.onboardedAt).toBeNull();
    const again = await provisionUser({ clerkId: user.clerkId!, email: user.email });
    expect(again.id).toBe(user.id);
    expect(again.memberships[0].organizationId).toBe(orgId);
    expect((await getSubscription(user.id)).plan).toBe('free');
  });
  it('links a seeded user by email without creating a duplicate or rebinding', async () => {
    const seeded = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@apexquality.com' } });
    if (seeded.clerkId) return; // already linked by an earlier run
    const linked = await provisionUser({ clerkId: `clerk_${tag}_seed`, email: 'ADMIN@apexquality.com' });
    expect(linked.id).toBe(seeded.id);
    const rebind = await provisionUser({ clerkId: `clerk_${tag}_other`, email: 'admin@apexquality.com' });
    expect(rebind.clerkId).toBe(`clerk_${tag}_seed`);
    await prisma.user.update({ where: { id: seeded.id }, data: { clerkId: null } }); // restore fixture
  });
});

describe('onboarding (4 steps)', () => {
  it('enforces order, validates, and only finishes after steps 1-3', async () => {
    const { user, orgId } = await mk('onb');
    await expect(saveOnboardingStep(user.id, orgId, 2, {})).rejects.toMatchObject({ code: 'ORDER' });
    await expect(finishOnboarding(user.id)).rejects.toMatchObject({ code: 'INCOMPLETE' });
    await expect(saveOnboardingStep(user.id, orgId, 1, { fullName: '', organizationName: '' })).rejects.toBeInstanceOf(FlowError);
    await saveOnboardingStep(user.id, orgId, 1, { fullName: 'Q Manager', organizationName: 'Acme Devices', title: 'QA lead' });
    await saveOnboardingStep(user.id, orgId, 2, { standards: ['ISO 13485:2016'], theme: 'dark', notifications: { digest: true } });
    await saveOnboardingStep(user.id, orgId, 3, { industry: 'Medical devices', region: 'EU', defaultDueDays: 20, safetyCriticalHours: 12 });
    const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
    expect(org.name).toBe('Acme Devices');
    expect((org.settings as any).region).toBe('EU');
    const list = await getChecklist(user.id, orgId);
    expect(list.find((i) => i.key === 'complaint')!.done).toBe(false);
    await finishOnboarding(user.id);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).onboardedAt).not.toBeNull();
    await expect(saveOnboardingStep(user.id, orgId, 1, { fullName: 'x', organizationName: 'y' })).rejects.toMatchObject({ code: 'ALREADY_DONE' });
  });
});

describe('simulated billing and usage limits', () => {
  it('needs a card for paid plans, issues an invoice, supports cancel and resume', async () => {
    const { user } = await mk('bill');
    await expect(changePlan(user.id, 'team')).rejects.toMatchObject({ code: 'CARD_REQUIRED' });
    await prisma.paymentCard.create({ data: { userId: user.id, brand: 'Visa', last4: '4242', expMonth: 12, expYear: 2099, isDefault: true } });
    await changePlan(user.id, 'team');
    expect((await getSubscription(user.id)).plan).toBe('team');
    const inv = await prisma.invoice.findMany({ where: { userId: user.id } });
    expect(inv).toHaveLength(1);
    expect(inv[0].amountCents).toBe(4900);
    await setCancelAtPeriodEnd(user.id, true);
    expect((await getSubscription(user.id)).cancelAtPeriodEnd).toBe(true);
    await setCancelAtPeriodEnd(user.id, false);
    await changePlan(user.id, 'free');
    expect((await getSubscription(user.id)).plan).toBe('free');
    await expect(setCancelAtPeriodEnd(user.id, true)).rejects.toMatchObject({ code: 'NO_CHANGE' });
  });
  it('downgrades to Free when a cancelled plan reaches period end', async () => {
    const { user } = await mk('lapse');
    await prisma.paymentCard.create({ data: { userId: user.id, brand: 'Visa', last4: '4242', expMonth: 12, expYear: 2099 } });
    await changePlan(user.id, 'scale');
    await setCancelAtPeriodEnd(user.id, true);
    await prisma.subscription.update({ where: { userId: user.id }, data: { periodEnd: new Date(Date.now() - 1000) } });
    expect((await getSubscription(user.id)).plan).toBe('free');
  });
  it('blocks complaint intake past the plan allowance', async () => {
    const { user, orgId } = await mk('limit');
    await expect(assertComplaintAllowance(user.id, orgId)).resolves.toBeUndefined();
    await prisma.complaint.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({
        complaintNumber: `${tag}-${i}`, organizationId: orgId, productName: 'P', originalDescription: 'd',
      })),
    });
    expect((await getUsage(user.id, orgId)).meters[0].used).toBe(25);
    await expect(assertComplaintAllowance(user.id, orgId)).rejects.toMatchObject({ code: 'PLAN_LIMIT', status: 402 });
  });
});

describe('API keys', () => {
  it('needs a verified email, stores only a hash, authenticates, enforces the plan cap and revokes', async () => {
    const { user } = await mk('keys');
    await expect(createApiKey(user.id, 'k', false)).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    const k = await createApiKey(user.id, 'ERP', true);
    expect(k.key.startsWith('sw_')).toBe(true);
    const row = await prisma.apiKey.findUniqueOrThrow({ where: { id: k.id } });
    expect(row.keyHash).not.toContain(k.key);
    expect(JSON.stringify(row)).not.toContain(k.key);
    expect((await authenticateApiKey(k.key))!.id).toBe(user.id);
    expect(await authenticateApiKey('sw_unknown')).toBeNull();
    await createApiKey(user.id, 'second', true);
    await expect(createApiKey(user.id, 'third', true)).rejects.toMatchObject({ code: 'PLAN_LIMIT' }); // Free: 2 keys
    await revokeApiKey(user.id, k.id);
    expect(await authenticateApiKey(k.key)).toBeNull();
  });
});

describe('deactivation and deletion', () => {
  it('deactivation keeps data, stops API keys, and reactivation restores access', async () => {
    const { user } = await mk('deact');
    const k = await createApiKey(user.id, 'k', true);
    await deactivateAccount(user.id);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).isActive).toBe(false);
    expect(await authenticateApiKey(k.key)).toBeNull();
    await reactivateAccount(user.id);
    expect((await authenticateApiKey(k.key))!.id).toBe(user.id);
  });
  it('deletion removes the user, their sole organization and app data, and calls the Clerk delete', async () => {
    const { user, orgId } = await mk('del');
    await createApiKey(user.id, 'k', true);
    await prisma.complaint.create({ data: { complaintNumber: `${tag}-del`, organizationId: orgId, productName: 'P', originalDescription: 'd' } });
    const calls: string[] = [];
    const r = await deleteAccount(user.id, { deleteClerk: async (id) => { calls.push(id); return true; } });
    expect(calls).toEqual([`clerk_${tag}_del`]);
    expect(r).toEqual({ clerkDeleted: true, organizationsDeleted: 1 });
    expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
    expect(await prisma.organization.findUnique({ where: { id: orgId } })).toBeNull();
    expect(await prisma.complaint.count({ where: { complaintNumber: `${tag}-del` } })).toBe(0);
    expect(await prisma.apiKey.count({ where: { userId: user.id } })).toBe(0);
  });
  it('rolls everything back when the Clerk delete fails', async () => {
    const { user, orgId } = await mk('delfail');
    await expect(deleteAccount(user.id, { deleteClerk: async () => { throw new Error('clerk down'); } })).rejects.toMatchObject({ code: 'DELETE_FAILED' });
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull();
    expect(await prisma.organization.findUnique({ where: { id: orgId } })).not.toBeNull();
  });
  it('refuses to delete a user who owns audit-relevant records in a shared organization', async () => {
    const lead = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@apexquality.com' } });
    const inv = await prisma.investigation.count({ where: { leadInvestigatorId: lead.id } });
    const capas = await prisma.capa.count({ where: { leadOwnerId: lead.id } });
    const approvals = await prisma.approvalRecord.count({ where: { approverId: lead.id } });
    if (inv + capas + approvals === 0) return; // fixture has none to protect
    await expect(deleteAccount(lead.id, { deleteClerk: async () => true })).rejects.toMatchObject({ code: 'REASSIGN_REQUIRED' });
    expect(await prisma.user.findUnique({ where: { id: lead.id } })).not.toBeNull();
  });
});
