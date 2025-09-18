import { route, json } from '@/lib/flow/api';
import { finishOnboarding } from '@/lib/flow/onboarding';

export const POST = route(async (_req, { session }) => {
  await finishOnboarding(session.userId);
  return json({ ok: true });
}, { cookieOnly: true });
