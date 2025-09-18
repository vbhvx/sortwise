import { route, json } from '@/lib/flow/api';
import { revokeApiKey } from '@/lib/flow/api-keys';

export const DELETE = route(async (_req, { session, params }) => {
  await revokeApiKey(session.userId, params.id);
  return json({ ok: true });
}, { cookieOnly: true });
