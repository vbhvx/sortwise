// Clerk is the identity layer (signup, login, email verification, OAuth, 2FA, password recovery).
// Keys come from the process environment only; without them the app degrades to "signed out".
export const clerkConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

/** Deletes the Clerk user through the backend API. Returns false when keys are not configured. */
export async function deleteClerkUser(clerkId: string): Promise<boolean> {
  if (!clerkConfigured()) return false;
  const { clerkClient } = await import('@clerk/nextjs/server');
  const client = await clerkClient();
  await client.users.deleteUser(clerkId);
  return true;
}

/** Best-effort: ends every Clerk session of the user (used by deactivation). */
export async function revokeClerkSessions(clerkId: string): Promise<boolean> {
  if (!clerkConfigured()) return false;
  try {
    const { clerkClient } = await import('@clerk/nextjs/server');
    const client = await clerkClient();
    const list = await client.sessions.getSessionList({ userId: clerkId, status: 'active' });
    await Promise.all(list.data.map((s) => client.sessions.revokeSession(s.id)));
    return true;
  } catch (e) {
    console.error('[clerk] revoke sessions failed', e);
    return false;
  }
}
