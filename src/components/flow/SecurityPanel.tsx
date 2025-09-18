'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useClerk } from '@clerk/nextjs';
import { Card, PageHead, api, btnGhost, btnPrimary, inputCls } from '@/components/flow/ui';

interface Key { id: string; name: string; prefix: string; lastUsedAt: string | null; revokedAt: string | null; createdAt: string }

export function SecurityPanel() {
  const { openUserProfile } = useClerk();
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState('');
  const [fresh, setFresh] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const r = await api('/api/v1/account/api-keys');
    if (r.ok) setKeys(r.data.keys);
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setErr(''); setFresh('');
    const r = await api('/api/v1/account/api-keys', 'POST', { name });
    if (!r.ok) return setErr(r.data.error ?? 'Could not create key.');
    setFresh(r.data.key); setName(''); load();
  };
  const revoke = async (id: string) => { await api(`/api/v1/account/api-keys/${id}`, 'DELETE'); load(); };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Security" sub="Sign-in security is provided by Clerk; API keys are managed here." />
      <Card title="Sign-in, two-factor and sessions">
        <p className="text-xs text-slate-600">Change your password, turn on an authenticator app or backup codes, manage connected Google or GitHub accounts, and see or end active sessions in the Clerk account dialog.</p>
        <button className={btnPrimary} onClick={() => openUserProfile()}>Manage sign-in and security</button>
      </Card>
      <Card title="API keys">
        <p className="text-xs text-slate-600">Use a key as <code>Authorization: Bearer sw_...</code> against the intake and read APIs. Keys need a verified email and are stored only as hashes.</p>
        <div className="flex gap-2">
          <input className={inputCls} placeholder="Key name, e.g. ERP intake" value={name} onChange={(e) => setName(e.target.value)} aria-label="Key name" />
          <button className={btnPrimary} onClick={create}>Create key</button>
        </div>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        {fresh && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs space-y-1" role="status">
            <p className="font-semibold text-amber-900">Copy this key now. It will not be shown again.</p>
            <code className="block break-all text-slate-900">{fresh}</code>
          </div>
        )}
        <ul className="divide-y divide-slate-100 text-sm">
          {keys.length === 0 && <li className="py-2 text-xs text-slate-500">No keys yet.</li>}
          {keys.map((k) => (
            <li key={k.id} className="py-2 flex items-center justify-between gap-2">
              <span><span className="font-medium">{k.name}</span> <code className="text-xs text-slate-500">{k.prefix}…</code>
                <span className="block text-[11px] text-slate-500">Created {new Date(k.createdAt).toLocaleDateString()} · {k.lastUsedAt ? `used ${new Date(k.lastUsedAt).toLocaleDateString()}` : 'never used'}{k.revokedAt ? ' · revoked' : ''}</span></span>
              {!k.revokedAt && <button className={btnGhost} onClick={() => revoke(k.id)}>Revoke</button>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
