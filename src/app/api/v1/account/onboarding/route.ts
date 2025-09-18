import { route, body, json } from '@/lib/flow/api';
import { saveOnboardingStep } from '@/lib/flow/onboarding';

export const POST = route(async (req, { session }) => {
  const b = await body(req);
  await saveOnboardingStep(session.userId, session.organizationId, Number(b.step), b.data);
  return json({ ok: true });
}, { cookieOnly: true });
