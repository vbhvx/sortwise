'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, PageHead, api, btnGhost } from '@/components/flow/ui';

export function NotificationsList() {
  const [items, setItems] = useState<any[]>([]);
  const load = useCallback(async () => {
    const r = await api('/api/v1/account/notifications');
    if (r.ok) setItems(r.data.notifications);
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHead title="Notifications" />
      <Card>
        <button className={btnGhost} onClick={async () => { await api('/api/v1/account/notifications', 'POST', {}); load(); }}>Mark all read</button>
        <ul className="divide-y divide-slate-100">
          {items.length === 0 && <li className="py-2 text-xs text-slate-500">Nothing yet.</li>}
          {items.map((n) => (
            <li key={n.id} className={`py-2 text-sm ${n.readAt ? 'text-slate-500' : 'text-slate-900 font-medium'}`}>
              {n.href ? <Link href={n.href}>{n.title}</Link> : n.title}
              {n.body && <span className="block text-xs font-normal text-slate-500">{n.body}</span>}
              <span className="block text-[11px] font-normal text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
