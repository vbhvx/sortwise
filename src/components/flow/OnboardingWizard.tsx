'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card, Field, PageHead, api, btnGhost, btnPrimary, inputCls } from '@/components/flow/ui';
import type { Prefs, ChecklistItem } from '@/lib/flow/onboarding';

interface Initial {
  fullName: string; title: string; department: string; organizationName: string; prefs: Prefs;
  industry: string; region: string; defaultDueDays: number; safetyCriticalHours: number;
}

const LABELS = ['Profile', 'Preferences', 'Configuration', 'Launch'];

export function OnboardingWizard({ initialStep, standards, regions, initial, checklist }: {
  initialStep: number; standards: string[]; regions: string[]; initial: Initial; checklist: ChecklistItem[];
}) {
  const [step, setStep] = useState(initialStep);
  const [f, setF] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (n: number, data: unknown) => {
    setBusy(true); setError('');
    const r = await api('/api/v1/account/onboarding', 'POST', { step: n, data });
    setBusy(false);
    if (!r.ok) return setError(r.data.error ?? 'Could not save.');
    setStep(n + 1);
  };
  const finish = async () => {
    setBusy(true); setError('');
    const r = await api('/api/v1/account/onboarding/finish', 'POST');
    if (!r.ok) { setBusy(false); return setError(r.data.error ?? 'Could not finish.'); }
    window.location.assign('/dashboard');
  };
  const toggleStd = (s: string) =>
    setF({ ...f, prefs: { ...f.prefs, standards: f.prefs.standards.includes(s) ? f.prefs.standards.filter((x) => x !== s) : [...f.prefs.standards, s] } });
  const setNote = (k: keyof Prefs['notifications']) => setF({ ...f, prefs: { ...f.prefs, notifications: { ...f.prefs.notifications, [k]: !f.prefs.notifications[k] } } });

  return (
    <div className="space-y-5" data-testid="onboarding">
      <PageHead title="Set up your quality workspace" sub={`Step ${step} of 4. You need to finish this before using the app.`} />
      <ol className="flex gap-2 text-[11px] font-semibold">
        {LABELS.map((l, i) => (
          <li key={l} className={`flex-1 rounded-md px-2 py-1.5 text-center border ${i + 1 === step ? 'bg-brand-600 text-white border-brand-600' : i + 1 < step ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>{i + 1}. {l}</li>
        ))}
      </ol>
      {error && <p role="alert" className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>}

      {step === 1 && (
        <Card title="Profile">
          <Field label="Your name"><input className={inputCls} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
          <Field label="Organization (the site or company handling complaints)"><input className={inputCls} value={f.organizationName} onChange={(e) => setF({ ...f, organizationName: e.target.value })} /></Field>
          <Field label="Job title"><input className={inputCls} placeholder="Quality manager" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Department"><input className={inputCls} placeholder="Quality assurance" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
          <button className={btnPrimary} disabled={busy} onClick={() => save(1, { fullName: f.fullName, organizationName: f.organizationName, title: f.title, department: f.department })}>Continue</button>
        </Card>
      )}

      {step === 2 && (
        <Card title="Preferences">
          <p className="text-xs text-slate-600">Standards you work to (used to prefill regulatory applicability):</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {standards.map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.prefs.standards.includes(s)} onChange={() => toggleStd(s)} /> {s}</label>
            ))}
          </div>
          <Field label="Theme">
            <select className={inputCls} value={f.prefs.theme} onChange={(e) => setF({ ...f, prefs: { ...f.prefs, theme: e.target.value as Prefs['theme'] } })}>
              <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
            </select>
          </Field>
          <fieldset className="space-y-1">
            <legend className="text-xs font-medium text-slate-700">Email notifications</legend>
            {([['critical', 'Critical and safety-related complaints'], ['overdue', 'Overdue complaints'], ['capaDue', 'CAPA due dates'], ['digest', 'Weekly digest']] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.prefs.notifications[k]} onChange={() => setNote(k)} /> {label}</label>
            ))}
          </fieldset>
          <div className="flex gap-2"><button className={btnGhost} onClick={() => setStep(1)}>Back</button><button className={btnPrimary} disabled={busy} onClick={() => save(2, f.prefs)}>Continue</button></div>
        </Card>
      )}

      {step === 3 && (
        <Card title="Initial configuration">
          <Field label="Industry"><input className={inputCls} value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} /></Field>
          <Field label="Region (regulatory)">
            <select className={inputCls} value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>{regions.map((r) => <option key={r}>{r}</option>)}</select>
          </Field>
          <Field label="Default complaint due (days after receipt)"><input type="number" min={1} max={365} className={inputCls} value={f.defaultDueDays} onChange={(e) => setF({ ...f, defaultDueDays: Number(e.target.value) })} /></Field>
          <Field label="Safety-critical review window (hours)"><input type="number" min={1} max={720} className={inputCls} value={f.safetyCriticalHours} onChange={(e) => setF({ ...f, safetyCriticalHours: Number(e.target.value) })} /></Field>
          <div className="flex gap-2"><button className={btnGhost} onClick={() => setStep(2)}>Back</button>
            <button className={btnPrimary} disabled={busy} onClick={() => save(3, { industry: f.industry, region: f.region, defaultDueDays: f.defaultDueDays, safetyCriticalHours: f.safetyCriticalHours })}>Continue</button></div>
        </Card>
      )}

      {step === 4 && (
        <Card title="Launch checklist">
          <p className="text-xs text-slate-600">These are the first things to do once you are in. They tick off as you complete them.</p>
          <ul className="space-y-1.5 text-sm">
            {checklist.map((i) => (
              <li key={i.key} className="flex items-center gap-2"><span aria-hidden>{i.done ? '✓' : '○'}</span><Link href={i.href} className="text-slate-700">{i.label}</Link></li>
            ))}
          </ul>
          <button className={btnPrimary} disabled={busy} onClick={finish}>Finish onboarding</button>
        </Card>
      )}
    </div>
  );
}
