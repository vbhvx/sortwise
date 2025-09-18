import { accountRoute, json } from '@/lib/flow/api';
import { reactivateAccount } from '@/lib/flow/lifecycle';

export const POST = accountRoute(async (_req, { user }) => {
  await reactivateAccount(user.id);
  return json({ ok: true });
});
