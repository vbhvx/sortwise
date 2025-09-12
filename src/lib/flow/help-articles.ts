export interface HelpArticle { id: string; title: string; body: string; tags: string[] }

export const HELP_ARTICLES: HelpArticle[] = [
  { id: 'log-complaint', title: 'Log a complaint', tags: ['intake', 'complaint'], body: 'Open New Intake, describe what the customer reported and add product, lot and serial. The original description is stored unchanged; extraction and triage run on a copy.' },
  { id: 'triage', title: 'How risk-based triage works', tags: ['triage', 'risk', 'priority'], body: 'Triage applies the configured rules (safety, reportability, severity) and suggests a priority. A reviewer can override with a rationale, and both are kept in the audit trail.' },
  { id: 'investigation', title: 'Start an investigation and root-cause analysis', tags: ['investigation', 'root cause'], body: 'From a complaint that needs investigation, create the investigation, add tasks and evidence, then record 5 Whys or fishbone hypotheses. Verified findings feed the CAPA.' },
  { id: 'capa', title: 'Create and close a CAPA', tags: ['capa', 'effectiveness'], body: 'A CAPA links to complaints and investigations, needs approval before implementation, and closes only after an effectiveness review.' },
  { id: 'api-keys', title: 'API keys for intake integrations', tags: ['api', 'keys', 'security'], body: 'Create a key under Security (verified email required). Send it as Authorization: Bearer sw_... to POST /api/v1/intake. The full key is shown once; revoke it any time.' },
  { id: 'signin', title: 'Password, two-factor and sessions', tags: ['password', '2fa', 'login', 'sessions'], body: 'Sign-in is handled by Clerk. Open Security and choose Manage sign-in and security to change your password, add an authenticator app or passkey, and see or end sessions.' },
  { id: 'billing', title: 'Plans and simulated billing', tags: ['billing', 'plan', 'invoice'], body: 'Free, Team and Scale differ only by usage limits. Billing is simulated: cards store only brand and last four digits and no money moves.' },
  { id: 'deactivate', title: 'Deactivate or delete your account', tags: ['deactivate', 'delete', 'account'], body: 'Deactivation keeps your data and lets you reactivate at login. Deletion removes your account and the data of organizations where you are the only member, and cannot be undone.' },
];

export function searchArticles(q: string): HelpArticle[] {
  const t = q.trim().toLowerCase();
  if (!t) return HELP_ARTICLES;
  return HELP_ARTICLES.filter((a) => `${a.title} ${a.body} ${a.tags.join(' ')}`.toLowerCase().includes(t));
}
