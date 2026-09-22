'use client';

import React from 'react';
import { SignOutButton, useClerk, useUser } from '@clerk/nextjs';
import { LifeBuoy, LogOut, UserCircle } from 'lucide-react';

/** Account, security and sign-out, backed by Clerk. */
export function AccountPanel() {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
      <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
        <UserCircle className="w-4 h-4 text-slate-600" />
        Your account
      </h2>

      {!isLoaded ? (
        <p className="text-xs text-slate-500">Loading your account…</p>
      ) : user ? (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div><dt className="text-xs text-slate-500">Name</dt><dd className="font-medium text-slate-900">{user.fullName ?? 'Not set'}</dd></div>
          <div><dt className="text-xs text-slate-500">Email</dt><dd className="font-medium text-slate-900">{user.primaryEmailAddress?.emailAddress ?? 'Not set'}</dd></div>
        </dl>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => openUserProfile()}
          className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 min-h-[40px]"
        >
          Manage profile and security
        </button>
        <a
          href="/docs"
          className="px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 min-h-[40px]"
        >
          <LifeBuoy className="w-3.5 h-3.5" /> Help and support
        </a>
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 flex items-center gap-1.5 min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </SignOutButton>
      </div>
      <p className="text-[11px] text-slate-500">Profile, email addresses, password and active sessions are managed in the account dialog.</p>
    </div>
  );
}
