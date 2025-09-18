import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Inter } from 'next/font/google';
import './globals.css';
import { clerkConfigured } from '@/lib/flow/clerk';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Sortwise | AI-Assisted Complaint Management & Quality Intelligence',
  description:
    'Full-stack quality operations platform with evidence preservation, risk-based triage, duplicate detection, root-cause analysis, and auditable CAPA workflows.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const body = (
    <html lang="en">
      <body className={`${inter.className} min-h-screen flex flex-col bg-slate-50 text-slate-900`}>{children}</body>
    </html>
  );
  // Without Clerk keys the app still builds and serves public pages; sign-in shows a setup notice.
  return clerkConfigured() ? <ClerkProvider>{body}</ClerkProvider> : body;
}
