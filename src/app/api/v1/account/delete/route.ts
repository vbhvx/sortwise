import { accountRoute, body, json, requireReverification } from '@/lib/flow/api';
import { assertConfirmation, deleteAccount } from '@/lib/flow/lifecycle';
import { rateLimit } from '@/lib/flow/rate-limit';

export const POST = accountRoute(async (req, { user }) => {
  rateLimit('delete', user.id, 5, 3600);
  const b = await body(req);
  assertConfirmation('delete', b.confirm, user.email);
  const blocked = await requireReverification();
  if (blocked) return blocked;
  const r = await deleteAccount(user.id);
  return json({ ok: true, ...r });
});
