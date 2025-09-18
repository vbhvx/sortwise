import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getSession } from '@/lib/auth/session';
import { readPrefs } from '@/lib/flow/onboarding';
import { AccountSettings } from '@/components/flow/AccountSettings';

export default async function AccountPage() {
  const s = await getSession();
  if (!s) redirect('/dashboard');
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.userId } });
  return (
    <AccountSettings
      email={user.email}
      organization={s.organizationName}
      initial={{ fullName: user.fullName, title: user.title ?? '', department: user.department ?? '', prefs: readPrefs(user.prefs) }}
    />
  );
}
