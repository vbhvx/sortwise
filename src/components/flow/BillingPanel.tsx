'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, Field, PageHead, api, btnGhost, btnPrimary, inputCls } from '@/components/flow/ui';
import { formatPrice } from '@/lib/flow/plans';

export function BillingPanel() {
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [card, setCard] = useState({ number: '', expMonth: '', expYear: '' });
  const [chosen, setChosen] = useState('');

  const load = useCallback(async () => {
    const r = await api('/api/v1/account/billing');
    if (r.ok) setD(r.data);
  }, []);
  useEffect(() => {
    load();
    const m = document.cookie.match(/(?:^|; )sw_plan=([a-z]+)/);
    if (m) setChosen(m[1]);
  }, [load]);

  const act = async (path: string, payload: unknown, ok: string) => {
    const r = await api(path, 'POST', payload);
    setMsg(r.ok ? ok : r.data.error ?? 'Failed.');
    if (r.ok) load();
  };

  if (!d) return <p className="text-sm text-slate-500">Loading billing…</p>;
  const sub = d.subscription;
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHead title="Billing and subscription" sub="Billing is simulated: no payment provider is connected and no money moves." />
      {msg && <p role="status" className="text-sm text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2">{msg}</p>}
      <Card title="Current plan">
        <p className="text-sm"><strong>{d.plan.name}</strong> · {formatPrice(d.plan.priceCents)} · period ends {new Date(sub.periodEnd).toLocaleDateString()}
          {sub.cancelAtPeriodEnd && <span className="ml-2 text-amber-700">Cancels at period end</span>}</p>
        <ul className="text-xs text-slate-600 grid sm:grid-cols-3 gap-2">
          {d.meters.map((m: any) => <li key={m.key}>{m.label}: {m.used} / {m.limit}</li>)}
        </ul>
        {sub.plan !== 'free' && (
          <button className={btnGhost} onClick={() => act('/api/v1/account/billing/cancel', { cancel: !sub.cancelAtPeriodEnd }, sub.cancelAtPeriodEnd ? 'Subscription resumed.' : 'Subscription will cancel at period end.')}>
            {sub.cancelAtPeriodEnd ? 'Resume subscription' : 'Cancel at period end'}
          </button>
        )}
      </Card>
      <div className="grid md:grid-cols-3 gap-3">
        {d.plans.map((p: any) => (
          <Card key={p.id} title={p.name}>
            <p className="text-lg font-bold">{formatPrice(p.priceCents)}</p>
            <p className="text-xs text-slate-600">{p.blurb}</p>
            <ul className="text-xs text-slate-600 space-y-0.5">
              <li>{p.limits.complaintsPerPeriod} complaints per period</li><li>{p.limits.aiRunsPerPeriod} AI analysis runs</li><li>{p.limits.apiKeys} API keys</li>
            </ul>
            {chosen === p.id && sub.plan !== p.id && <p className="text-[11px] text-brand-700">Chosen at signup</p>}
            <button className={sub.plan === p.id ? btnGhost : btnPrimary} disabled={sub.plan === p.id}
              onClick={() => act('/api/v1/account/billing/plan', { plan: p.id }, `Plan changed to ${p.name}.`)}>
              {sub.plan === p.id ? 'Current plan' : p.priceCents > d.plan.priceCents ? 'Upgrade' : 'Switch'}
            </button>
          </Card>
        ))}
      </div>
      <Card title="Payment cards (simulated)">
        <ul className="text-sm divide-y divide-slate-100">
          {d.cards.length === 0 && <li className="py-2 text-xs text-slate-500">No card. Use 4242 4242 4242 4242 with any future expiry.</li>}
          {d.cards.map((c: any) => (
            <li key={c.id} className="py-2 flex justify-between items-center">{c.brand} ending {c.last4} · {String(c.expMonth).padStart(2, '0')}/{c.expYear}{c.isDefault ? ' (default)' : ''}
              <button className={btnGhost} onClick={async () => { const r = await api(`/api/v1/account/billing/cards/${c.id}`, 'DELETE'); setMsg(r.ok ? 'Card removed.' : r.data.error); load(); }}>Remove</button></li>
          ))}
        </ul>
        <div className="grid sm:grid-cols-4 gap-2 items-end">
          <Field label="Card number"><input className={inputCls} inputMode="numeric" autoComplete="off" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} /></Field>
          <Field label="Exp. month"><input className={inputCls} value={card.expMonth} onChange={(e) => setCard({ ...card, expMonth: e.target.value })} /></Field>
          <Field label="Exp. year"><input className={inputCls} value={card.expYear} onChange={(e) => setCard({ ...card, expYear: e.target.value })} /></Field>
          <button className={btnPrimary} onClick={async () => { await act('/api/v1/account/billing/cards', card, 'Card added.'); setCard({ number: '', expMonth: '', expYear: '' }); }}>Add card</button>
        </div>
      </Card>
      <Card title="Invoices (simulated)">
        <ul className="text-sm divide-y divide-slate-100">
          {d.invoices.length === 0 && <li className="py-2 text-xs text-slate-500">No invoices yet.</li>}
          {d.invoices.map((i: any) => (<li key={i.id} className="py-2 flex justify-between"><span>{i.number} · {i.description}</span><span>${(i.amountCents / 100).toFixed(2)} · {i.status} · {new Date(i.issuedAt).toLocaleDateString()}</span></li>))}
        </ul>
      </Card>
    </div>
  );
}
