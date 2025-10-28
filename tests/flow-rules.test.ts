import { describe, it, expect, beforeEach } from 'vitest';
import { decideRoute, gateFor, isSameOrigin } from '@/lib/flow/routes';
import { PLANS, PLAN_ORDER } from '@/lib/flow/plans';
import { luhn, parseCard } from '@/lib/flow/cards';
import { RateLimitError, rateLimit, resetRateLimits } from '@/lib/flow/rate-limit';
import { hashKey } from '@/lib/flow/api-keys';
import { assertConfirmation } from '@/lib/flow/lifecycle';
import { searchArticles } from '@/lib/flow/help-articles';
import { validatePrefs, DEFAULT_PREFS } from '@/lib/flow/onboarding';

describe('RULES block: routing', () => {
  it('sends a logged-out visitor on a protected page to login (Clerk returns them afterwards)', () => {
    for (const p of ['/dashboard', '/complaints', '/complaints/new', '/billing', '/security', '/onboarding', '/settings']) {
      expect(decideRoute(p, false)).toEqual({ action: 'protect' });
    }
  });
  it('shows the landing page at / when logged out and the dashboard when logged in', () => {
    expect(decideRoute('/', false)).toEqual({ action: 'rewrite', to: '/landing/index.html' });
    expect(decideRoute('/', true)).toEqual({ action: 'redirect', to: '/dashboard' });
  });
  it('keeps the public pages open to everyone', () => {
    for (const p of ['/explore', '/pricing', '/about', '/contact', '/docs']) {
      expect(decideRoute(p, false)).toEqual({ action: 'next' });
      expect(decideRoute(p, true)).toEqual({ action: 'next' });
    }
  });
  it('sends a logged-in user on login or signup to the dashboard', () => {
    expect(decideRoute('/sign-in', true)).toEqual({ action: 'redirect', to: '/dashboard' });
    expect(decideRoute('/sign-up/verify-email-address', true)).toEqual({ action: 'redirect', to: '/dashboard' });
    expect(decideRoute('/sign-in', false)).toEqual({ action: 'next' });
  });
  it('sends unknown addresses to the dashboard (logged in) or login (logged out)', () => {
    expect(decideRoute('/nope/at/all', true)).toEqual({ action: 'redirect', to: '/dashboard' });
    expect(decideRoute('/nope/at/all', false)).toEqual({ action: 'redirect', to: '/sign-in' });
  });
  it('redirects every app page to onboarding until it is finished, and away once done', () => {
    expect(gateFor({ isActive: true, onboarded: false }, '/dashboard')).toBe('/onboarding');
    expect(gateFor({ isActive: true, onboarded: false }, '/complaints')).toBe('/onboarding');
    expect(gateFor({ isActive: true, onboarded: false }, '/onboarding')).toBeNull();
    expect(gateFor({ isActive: true, onboarded: true }, '/onboarding')).toBe('/dashboard');
    expect(gateFor({ isActive: true, onboarded: true }, '/dashboard')).toBeNull();
  });
  it('sends a deactivated account to reactivation', () => {
    expect(gateFor({ isActive: false, onboarded: true }, '/dashboard')).toBe('/reactivate');
    expect(gateFor({ isActive: false, onboarded: true }, '/reactivate')).toBeNull();
    expect(gateFor({ isActive: true, onboarded: true }, '/reactivate')).toBe('/dashboard');
  });
  it('refuses cross-origin state-changing calls', () => {
    expect(isSameOrigin('https://evil.example', 'app.example')).toBe(false);
    expect(isSameOrigin('https://app.example', 'app.example')).toBe(true);
    expect(isSameOrigin(null, 'app.example')).toBe(true);
    expect(isSameOrigin('not a url', 'app.example')).toBe(false);
  });
  it('requires a typed confirmation for destructive actions (Clerk owns the password)', () => {
    expect(() => assertConfirmation('deactivate', 'nope', 'a@b.co')).toThrow();
    expect(() => assertConfirmation('deactivate', 'deactivate', 'a@b.co')).not.toThrow();
    expect(() => assertConfirmation('delete', 'wrong@b.co', 'a@b.co')).toThrow();
    expect(() => assertConfirmation('delete', 'A@B.co', 'a@b.co')).not.toThrow();
  });
});

describe('plans, cards, keys, limiter', () => {
  it('has Free plus two paid tiers that differ by usage limits only', () => {
    expect(PLAN_ORDER).toHaveLength(3);
    expect(PLANS.free.priceCents).toBe(0);
    expect(PLANS.team.limits.complaintsPerPeriod).toBeGreaterThan(PLANS.free.limits.complaintsPerPeriod);
    expect(PLANS.scale.limits.apiKeys).toBeGreaterThan(PLANS.team.limits.apiKeys);
  });
  it('validates simulated cards and keeps only brand and last four', () => {
    expect(luhn('4242424242424242')).toBe(true);
    const ok = parseCard({ number: '4242 4242 4242 4242', expMonth: 12, expYear: 2099 });
    expect(ok).toEqual({ brand: 'Visa', last4: '4242', expMonth: 12, expYear: 2099 });
    expect('error' in parseCard({ number: '4242424242424241', expMonth: 12, expYear: 2099 })).toBe(true);
    expect('error' in parseCard({ number: '4242424242424242', expMonth: 1, expYear: 2001 })).toBe(true);
  });
  it('hashes API keys deterministically with SHA-256', () => {
    expect(hashKey('sw_x')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashKey('sw_x')).toBe(hashKey('sw_x'));
    expect(hashKey('sw_x')).not.toBe(hashKey('sw_y'));
  });
  describe('rate limiter', () => {
    beforeEach(() => resetRateLimits());
    it('blocks after the limit within a window', () => {
      for (let i = 0; i < 3; i++) rateLimit('t', 'k', 3, 60);
      expect(() => rateLimit('t', 'k', 3, 60)).toThrow(RateLimitError);
      expect(() => rateLimit('t', 'other', 3, 60)).not.toThrow();
    });
  });
  it('searches help articles', () => {
    expect(searchArticles('api key').map((a) => a.id)).toContain('api-keys');
    expect(searchArticles('zzzzzz')).toHaveLength(0);
  });
  it('sanitises preferences', () => {
    const p = validatePrefs({ theme: 'neon', standards: ['ISO 13485:2016', 'bogus'], notifications: { digest: true } }, DEFAULT_PREFS);
    expect(p.theme).toBe('light');
    expect(p.standards).toEqual(['ISO 13485:2016']);
    expect(p.notifications.digest).toBe(true);
  });
});
