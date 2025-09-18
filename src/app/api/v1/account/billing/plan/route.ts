import { route, body, json } from '@/lib/flow/api';
import { changePlan } from '@/lib/flow/billing';

export const POST = route(async (req, { session }) => {
  const b = await body(req);
  await changePlan(session.userId, String(b.plan));
  return json({ ok: true });
}, { cookieOnly: true });
