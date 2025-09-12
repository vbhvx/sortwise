// Pure routing rules for the account flow. Used by src/middleware.ts and unit-tested.

export const STATIC_PAGES = ['/explore', '/pricing', '/docs', '/about', '/contact'] as const;

/** Pages that need a signed-in user. */
export const APP_PREFIXES = [
  '/dashboard', '/complaints', '/investigations', '/capas', '/audit', '/settings',
  '/onboarding', '/reactivate', '/account', '/billing', '/security', '/help',
  '/notifications', '/messages', '/profile',
] as const;

export const AUTH_PREFIXES = ['/sign-in', '/sign-up'] as const;

export type RouteDecision =
  | { action: 'next' }
  | { action: 'rewrite'; to: string }
  | { action: 'redirect'; to: string }
  | { action: 'protect' };

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export function decideRoute(path: string, signedIn: boolean): RouteDecision {
  if (path === '/') {
    return signedIn ? { action: 'redirect', to: '/dashboard' } : { action: 'rewrite', to: '/landing/index.html' };
  }
  if ((STATIC_PAGES as readonly string[]).includes(path)) return { action: 'next' };
  if (AUTH_PREFIXES.some((p) => under(path, p))) {
    return signedIn ? { action: 'redirect', to: '/dashboard' } : { action: 'next' };
  }
  if (APP_PREFIXES.some((p) => under(path, p))) {
    return signedIn ? { action: 'next' } : { action: 'protect' };
  }
  // Unknown address: dashboard when logged in, login when logged out.
  return { action: 'redirect', to: signedIn ? '/dashboard' : '/sign-in' };
}

/** Where a signed-in user belongs given their account state (used by layouts). */
export function gateFor(
  state: { isActive: boolean; onboarded: boolean },
  path: string,
): string | null {
  if (!state.isActive) return path === '/reactivate' ? null : '/reactivate';
  if (path === '/reactivate') return '/dashboard';
  if (!state.onboarded) return path === '/onboarding' ? null : '/onboarding';
  if (path === '/onboarding') return '/dashboard';
  return null;
}

/** Same-origin check for state-changing API calls made with cookies. */
export function isSameOrigin(origin: string | null, host: string | null): boolean {
  if (!origin) return true; // non-browser clients send no Origin
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
