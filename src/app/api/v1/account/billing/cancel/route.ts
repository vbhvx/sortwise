import { route, body, json } from '@/lib/flow/api';
import { setCancelAtPeriodEnd } from '@/lib/flow/billing';

export const POST = route(async (req, { session }) => {
  const b = await body(req);
  await setCancelAtPeriodEnd(session.userId, b.cancel !== false);
  return json({ ok: true });
}, { cookieOnly: true });
