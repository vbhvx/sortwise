import { accountRoute, body, json, requireReverification } from '@/lib/flow/api';
import { assertConfirmation, deactivateAccount } from '@/lib/flow/lifecycle';
import { rateLimit } from '@/lib/flow/rate-limit';

export const POST = accountRoute(async (req, { user }) => {
  rateLimit('deactivate', user.id, 5, 3600);
  const b = await body(req);
  assertConfirmation('deactivate', b.confirm, user.email);
  const blocked = await requireReverification();
  if (blocked) return blocked;
  const r = await deactivateAccount(user.id);
  return json({ ok: true, ...r });
});
