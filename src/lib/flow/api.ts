import { NextResponse } from 'next/server';
import { getSession, type AuthSession } from '@/lib/auth/session';
import { FlowError } from '@/lib/flow/errors';
import { RateLimitError } from '@/lib/flow/rate-limit';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/** Wraps a handler: auth (cookie or Bearer), error mapping. */
export function route(
  handler: (req: Request, ctx: { session: AuthSession; params: any }) => Promise<Response>,
  opts: { cookieOnly?: boolean } = {},
) {
  return async (req: Request, ctx: { params?: any } = {}) => {
    try {
      const session = await getSession();
      if (!session) return json({ error: 'Unauthorized' }, 401);
      if (opts.cookieOnly && session.via === 'apikey') return json({ error: 'This action needs a signed-in browser session.' }, 403);
      return await handler(req, { session, params: ctx.params });
    } catch (e) {
      if (e instanceof FlowError) return json({ error: e.message, code: e.code }, e.status);
      if (e instanceof RateLimitError) {
        return NextResponse.json({ error: e.message, code: 'RATE_LIMIT' }, { status: 429, headers: { 'Retry-After': String(e.retryAfterSeconds) } });
      }
      console.error('[api]', e);
      return json({ error: 'Something went wrong.' }, 500);
    }
  };
}

export async function body(req: Request): Promise<any> {
  try {
    return await req.json();
  } catch {
    throw new FlowError('VALIDATION', 'Send a JSON body.');
  }
}

/**
 * Clerk re-authentication for destructive actions (replaces password confirmation).
 * Returns a Clerk "reverification" error response the client hook (useReverification) turns into a prompt.
 * Skipped when Clerk keys are absent, because then no browser session can exist.
 */
export async function requireReverification(): Promise<Response | null> {
  const { clerkConfigured } = await import('@/lib/flow/clerk');
  if (!clerkConfigured()) return null;
  const { auth, reverificationError } = await import('@clerk/nextjs/server');
  const { has } = await auth();
  if (!has({ reverification: 'strict' })) return NextResponse.json(reverificationError('strict'), { status: 403 });
  return null;
}

/** Like `route`, but also allows deactivated accounts (reactivation) and ignores API keys. */
export function accountRoute(handler: (req: Request, ctx: { user: any; clerkId: string | null }) => Promise<Response>) {
  return async (req: Request) => {
    try {
      const { resolveAccount } = await import('@/lib/auth/session');
      const acct = await resolveAccount();
      if (acct.status !== 'ok' || acct.via !== 'clerk') return json({ error: 'Unauthorized' }, 401);
      return await handler(req, { user: acct.user, clerkId: acct.clerkId });
    } catch (e) {
      if (e instanceof FlowError) return json({ error: e.message, code: e.code }, e.status);
      if (e instanceof RateLimitError) {
        return NextResponse.json({ error: e.message, code: 'RATE_LIMIT' }, { status: 429, headers: { 'Retry-After': String(e.retryAfterSeconds) } });
      }
      console.error('[api]', e);
      return json({ error: 'Something went wrong.' }, 500);
    }
  };
}
