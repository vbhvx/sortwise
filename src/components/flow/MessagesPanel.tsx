'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card, PageHead, api, btnGhost, btnPrimary, inputCls } from '@/components/flow/ui';

export function MessagesPanel() {
  const [threads, setThreads] = useState<any[]>([]);
  const [reply, setReply] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const r = await api('/api/v1/account/support');
    if (r.ok) setThreads(r.data.threads);
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Messages" sub="Your support requests. Start a new one from Help and support." />
      {threads.length === 0 && <Card><p className="text-xs text-slate-500">No support threads yet.</p></Card>}
      {threads.map((t) => (
        <Card key={t.id} title={`${t.subject} (${t.status})`}>
          <ul className="space-y-2">
            {t.messages.map((m: any) => (
              <li key={m.id} className={`text-sm rounded-lg px-3 py-2 ${m.fromUser ? 'bg-brand-50' : 'bg-slate-100'}`}>
                <span className="block text-[11px] text-slate-500">{m.fromUser ? 'You' : 'Sortwise support'} · {new Date(m.createdAt).toLocaleString()}</span>{m.body}
              </li>
            ))}
          </ul>
          {t.status === 'open' ? (
            <div className="flex gap-2">
              <input className={inputCls} placeholder="Reply" value={reply[t.id] ?? ''} onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })} aria-label={`Reply to ${t.subject}`} />
              <button className={btnPrimary} onClick={async () => { await api(`/api/v1/account/support/${t.id}`, 'POST', { message: reply[t.id] }); setReply({ ...reply, [t.id]: '' }); load(); }}>Send</button>
              <button className={btnGhost} onClick={async () => { await api(`/api/v1/account/support/${t.id}`, 'PATCH', { status: 'closed' }); load(); }}>Close</button>
            </div>
          ) : (
            <button className={btnGhost} onClick={async () => { await api(`/api/v1/account/support/${t.id}`, 'PATCH', { status: 'open' }); load(); }}>Reopen</button>
          )}
        </Card>
      ))}
    </div>
  );
}
