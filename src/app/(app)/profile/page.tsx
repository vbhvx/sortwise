import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getSession } from '@/lib/auth/session';
import { Card, PageHead } from '@/components/flow/ui';

export default async function ProfilePage() {
  const s = await getSession();
  if (!s) redirect('/dashboard');
  const [user, activity] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: s.userId } }),
    prisma.auditEvent.findMany({ where: { organizationId: s.organizationId, actorId: s.userId }, orderBy: { createdAt: 'desc' }, take: 15 }),
  ]);
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Profile" sub="Your details and recent activity." />
      <Card title="Personal info">
        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div><dt className="text-xs text-slate-500">Name</dt><dd>{user.fullName}</dd></div>
          <div><dt className="text-xs text-slate-500">Email</dt><dd>{user.email}</dd></div>
          <div><dt className="text-xs text-slate-500">Job title</dt><dd>{user.title ?? 'Not set'}</dd></div>
          <div><dt className="text-xs text-slate-500">Department</dt><dd>{user.department ?? 'Not set'}</dd></div>
          <div><dt className="text-xs text-slate-500">Organization</dt><dd>{s.organizationName}</dd></div>
          <div><dt className="text-xs text-slate-500">Role</dt><dd>{s.role}</dd></div>
        </dl>
        <p className="text-xs text-slate-500">Edit these in <Link href="/account" className="text-brand-700 underline">Account settings</Link>. Connected sign-in accounts (Google, GitHub) are managed in <Link href="/security" className="text-brand-700 underline">Security</Link>.</p>
      </Card>
      <Card title="Your activity">
        {activity.length === 0 ? <p className="text-xs text-slate-500">No recorded activity yet.</p> : (
          <ul className="space-y-1 text-sm">{activity.map((e) => (<li key={e.id}><span className="font-semibold">{e.action}</span> <span className="text-slate-500 text-xs">{e.entityType} · {e.createdAt.toLocaleString()}</span></li>))}</ul>
        )}
      </Card>
    </div>
  );
}
