'use client';

import { useEffect } from 'react';
import { PLANS, formatPrice, type PlanId } from '@/lib/flow/plans';

/** Shows the plan picked on the Pricing page and remembers it for Billing (cookie, no secrets). */
export function PlanBanner({ plan }: { plan: PlanId }) {
  useEffect(() => {
    document.cookie = `sw_plan=${plan}; path=/; max-age=86400; SameSite=Lax`;
  }, [plan]);
  const p = PLANS[plan];
  return (
    <div className="max-w-md w-full rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900" role="status">
      You chose the <strong>{p.name}</strong> plan ({formatPrice(p.priceCents)}, simulated). Create your account first; you can confirm the plan in Billing.
    </div>
  );
}
