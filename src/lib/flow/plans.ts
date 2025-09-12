// Simulated plans. Limits are usage limits only (no feature gates); no real money moves.
export type PlanId = 'free' | 'team' | 'scale';

export interface Plan {
  id: PlanId;
  name: string;
  priceCents: number;
  blurb: string;
  limits: { complaintsPerPeriod: number; aiRunsPerPeriod: number; apiKeys: number };
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free', name: 'Free', priceCents: 0, blurb: 'For a quality team trying Sortwise.',
    limits: { complaintsPerPeriod: 25, aiRunsPerPeriod: 100, apiKeys: 2 },
  },
  team: {
    id: 'team', name: 'Team', priceCents: 4900, blurb: 'For a site running its complaint file here.',
    limits: { complaintsPerPeriod: 250, aiRunsPerPeriod: 2000, apiKeys: 10 },
  },
  scale: {
    id: 'scale', name: 'Scale', priceCents: 19900, blurb: 'For multi-site intake and integrations.',
    limits: { complaintsPerPeriod: 2500, aiRunsPerPeriod: 20000, apiKeys: 50 },
  },
};

export const PLAN_ORDER: PlanId[] = ['free', 'team', 'scale'];
export const PERIOD_DAYS = 30;

export const isPlanId = (v: unknown): v is PlanId => typeof v === 'string' && v in PLANS;
export const planOf = (v: string | null | undefined): Plan => (isPlanId(v) ? PLANS[v] : PLANS.free);
export const formatPrice = (cents: number) => (cents === 0 ? 'Free' : `$${(cents / 100).toFixed(0)}/month`);
