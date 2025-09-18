'use client';

import { useState } from 'react';
import { SignOutButton } from '@clerk/nextjs';
import { api, btnGhost, btnPrimary } from '@/components/flow/ui';

export function ReactivateButton() {
  const [err, setErr] = useState('');
  return (
    <div className="space-y-2">
      {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
      <div className="flex gap-2">
        <button className={btnPrimary} onClick={async () => {
          const r = await api('/api/v1/account/reactivate', 'POST');
          if (r.ok) window.location.assign('/dashboard'); else setErr(r.data.error ?? 'Could not reactivate.');
        }}>Reactivate and log in</button>
        <SignOutButton redirectUrl="/sign-in"><button className={btnGhost}>Sign out</button></SignOutButton>
      </div>
    </div>
  );
}
