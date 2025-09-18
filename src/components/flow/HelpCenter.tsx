'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card, Field, PageHead, api, btnPrimary, inputCls } from '@/components/flow/ui';
import { searchArticles } from '@/lib/flow/help-articles';

export function HelpCenter() {
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const results = searchArticles(q);

  const send = async () => {
    const r = await api('/api/v1/account/support', 'POST', { subject, message });
    if (r.ok) { setStatus('Request sent. Follow it in Messages.'); setSubject(''); setMessage(''); } else setStatus(r.data.error ?? 'Could not send.');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Help and support" sub="Search the guides or send a support request." />
      <Card title="Help articles">
        <input className={inputCls} placeholder="Search, e.g. triage, API key, billing" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search help" />
        <ul className="space-y-2">
          {results.length === 0 && <li className="text-xs text-slate-500">No article matches. Send us a request below.</li>}
          {results.map((a) => (
            <li key={a.id}><details className="rounded-lg border border-slate-200 px-3 py-2"><summary className="cursor-pointer text-sm font-semibold text-slate-800">{a.title}</summary><p className="text-sm text-slate-600 mt-1">{a.body}</p></details></li>
          ))}
        </ul>
      </Card>
      <Card title="Contact support">
        <Field label="Subject"><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Message"><textarea className={inputCls} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
        <div className="flex items-center gap-3"><button className={btnPrimary} onClick={send}>Send request</button>{status && <span role="status" className="text-xs text-slate-600">{status} <Link href="/messages" className="underline">Messages</Link></span>}</div>
      </Card>
    </div>
  );
}
