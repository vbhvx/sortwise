import React from 'react';

export const inputCls = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 min-h-[40px]';
export const btnPrimary = 'px-3.5 py-2 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-700 text-white shadow-sm min-h-[40px] disabled:opacity-50';
export const btnGhost = 'px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 min-h-[40px] disabled:opacity-50';
export const btnDanger = 'px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white min-h-[40px] disabled:opacity-50';

export function Card({ title, children, tone }: { title?: string; children: React.ReactNode; tone?: 'danger' }) {
  return (
    <section className={`bg-white rounded-xl border shadow-sm p-5 space-y-3 ${tone === 'danger' ? 'border-rose-200' : 'border-slate-200'}`}>
      {title && <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">{title}</h2>}
      {children}
    </section>
  );
}

export function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

export async function api(path: string, method = 'GET', payload?: unknown) {
  const res = await fetch(path, {
    method,
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
