'use client';

import React, { useState } from 'react';
import { useClerk, useReverification } from '@clerk/nextjs';
import { Card, Field, PageHead, api, btnDanger, btnGhost, btnPrimary, inputCls } from '@/components/flow/ui';
import type { Prefs } from '@/lib/flow/onboarding';

export function AccountSettings({ email, organization, initial }: {
  email: string; organization: string;
  initial: { fullName: string; title: string; department: string; prefs: Prefs };
}) {
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState('');
  const [confirmD, setConfirmD] = useState('');
  const [confirmX, setConfirmX] = useState('');
  const [danger, setDanger] = useState('');
  const { signOut } = useClerk();

  // Clerk re-authentication replaces password confirmation: the server asks for it and this hook prompts.
  const post = useReverification(async (path: string, confirm: string) => {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm }) });
    return { ...(await r.json().catch(() => ({}))), httpStatus: r.status };
  });

  const save = async () => {
    const r = await api('/api/v1/account/profile', 'PATCH', f);
    setMsg(r.ok ? 'Saved.' : r.data.error ?? 'Could not save.');
  };
  const setNote = (k: keyof Prefs['notifications']) => setF({ ...f, prefs: { ...f.prefs, notifications: { ...f.prefs.notifications, [k]: !f.prefs.notifications[k] } } });

  const deactivate = async () => {
    const r: any = await post('/api/v1/account/deactivate', confirmD);
    if (r?.ok) await signOut({ redirectUrl: '/sign-in' });
    else setDanger(r?.error ?? 'Not completed.');
  };
  const remove = async () => {
    const r: any = await post('/api/v1/account/delete', confirmX);
    if (r?.ok) { window.location.assign('/'); return; }
    setDanger(r?.error ?? 'Not completed.');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Account settings" sub={`${email} · ${organization}`} />
      <Card title="Profile">
        <Field label="Name"><input className={inputCls} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
        <Field label="Job title"><input className={inputCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Department"><input className={inputCls} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></Field>
      </Card>
      <Card title="Preferences">
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Language"><select className={inputCls} value={f.prefs.language} onChange={(e) => setF({ ...f, prefs: { ...f.prefs, language: e.target.value } })}><option value="en">English</option><option value="de">Deutsch</option><option value="fr">Francais</option></select></Field>
          <Field label="Time zone"><input className={inputCls} value={f.prefs.timezone} onChange={(e) => setF({ ...f, prefs: { ...f.prefs, timezone: e.target.value } })} /></Field>
          <Field label="Theme"><select className={inputCls} value={f.prefs.theme} onChange={(e) => setF({ ...f, prefs: { ...f.prefs, theme: e.target.value as Prefs['theme'] } })}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></Field>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-xs font-medium text-slate-700">Notifications</legend>
          {([['critical', 'Critical and safety-related complaints'], ['overdue', 'Overdue complaints'], ['capaDue', 'CAPA due dates'], ['digest', 'Weekly digest']] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.prefs.notifications[k]} onChange={() => setNote(k)} /> {label}</label>
          ))}
        </fieldset>
        <div className="flex items-center gap-3"><button className={btnPrimary} onClick={save}>Save changes</button>{msg && <span role="status" className="text-xs text-slate-600">{msg}</span>}</div>
      </Card>

      <Card title="Deactivate account">
        <p className="text-xs text-slate-600">Signs you out everywhere and pauses API keys. Your data is kept and you can reactivate when you log in. Type DEACTIVATE to confirm; Clerk may ask you to re-authenticate.</p>
        <input className={inputCls} placeholder="DEACTIVATE" value={confirmD} onChange={(e) => setConfirmD(e.target.value)} />
        <button className={btnGhost} disabled={confirmD.trim().toUpperCase() !== 'DEACTIVATE'} onClick={deactivate}>Deactivate my account</button>
      </Card>
      <Card title="Delete account" tone="danger">
        <p className="text-xs text-slate-600">Permanently removes your sign-in identity, your API keys, billing records, and the complaints, investigations, CAPAs and audit trail of any organization where you are the only member. This cannot be undone. Type your email to confirm.</p>
        <input className={inputCls} placeholder={email} value={confirmX} onChange={(e) => setConfirmX(e.target.value)} />
        <button className={btnDanger} disabled={confirmX.trim().toLowerCase() !== email.toLowerCase()} onClick={remove}>Delete my account permanently</button>
        {danger && <p role="alert" className="text-sm text-rose-700">{danger}</p>}
      </Card>
    </div>
  );
}
