'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, PlusCircle, KeyRound, LifeBuoy, FileSearch } from 'lucide-react';

interface Meter { key: string; label: string; used: number; limit: number }
interface Item { key: string; label: string; done: boolean; href: string }

/** Quick actions, launch checklist, plan usage meters and recent activity on the dashboard. */
export function DashboardFlowPanel() {
  const [usage, setUsage] = useState<{ plan: { name: string }; meters: Meter[]; checklist: Item[] } | null>(null);
  const [activity, setActivity] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/v1/account/usage').then((r) => (r.ok ? r.json() : null)).then(setUsage).catch(() => undefined);
    fetch('/api/v1/audit-events?limit=5').then((r) => (r.ok ? r.json() : null)).then((d) => setActivity(d?.events ?? d?.auditEvents ?? [])).catch(() => undefined);
  }, []);

  const done = usage?.checklist.filter((i) => i.done).length ?? 0;
  const total = usage?.checklist.length ?? 0;
  const actions = [
    { href: '/complaints/new', label: 'Log a complaint', icon: PlusCircle },
    { href: '/complaints', label: 'Review triage queue', icon: FileSearch },
    { href: '/security', label: 'Create an API key', icon: KeyRound },
    { href: '/help', label: 'Get help', icon: LifeBuoy },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" data-testid="dashboard-flow">
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Quick actions</h2>
        <div className="grid grid-cols-2 gap-2">
          {actions.map((a) => (
            <Link key={a.href} href={a.href} className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]">
              <a.icon className="w-4 h-4 text-brand-600" /> {a.label}
            </Link>
          ))}
        </div>
        <div className="pt-1 space-y-2">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Plan usage {usage && <span className="text-slate-500 normal-case font-medium">({usage.plan.name})</span>}
          </h2>
          {usage?.meters.map((m) => {
            const pct = Math.min(100, Math.round((m.used / m.limit) * 100));
            return (
              <div key={m.key}>
                <div className="flex justify-between text-[11px] text-slate-600"><span>{m.label}</span><span>{m.used} / {m.limit}</span></div>
                <div className="h-1.5 rounded bg-slate-100 overflow-hidden"><div className={`h-full ${pct >= 90 ? 'bg-rose-500' : 'bg-brand-500'}`} style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
          <Link href="/billing" className="text-[11px] font-semibold text-brand-700 hover:underline">Manage plan</Link>
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Get started <span className="text-slate-500 normal-case font-medium">({done}/{total})</span></h2>
        <ul className="space-y-1.5">
          {usage?.checklist.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="flex items-center gap-2 text-xs text-slate-700 hover:text-brand-700">
                {i.done ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Circle className="w-4 h-4 text-slate-300" />}
                <span className={i.done ? 'line-through text-slate-400' : ''}>{i.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Recent activity</h2>
        {activity.length === 0 ? (
          <p className="text-xs text-slate-500">Activity from the audit trail appears here.</p>
        ) : (
          <ul className="space-y-1.5">
            {activity.slice(0, 5).map((e: any) => (
              <li key={e.id} className="text-xs text-slate-700">
                <span className="font-semibold">{e.action}</span> <span className="text-slate-500">{e.entityType} · {new Date(e.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/audit" className="text-[11px] font-semibold text-brand-700 hover:underline">Open audit trail</Link>
      </section>
    </div>
  );
}
