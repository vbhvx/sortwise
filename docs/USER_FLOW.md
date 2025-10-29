# Account and user flow

Sortwise follows the Rivet user flow with one deliberate difference: **Clerk is the identity layer**
(owner decision). Signup, login, email verification, OAuth, 2FA and password recovery are Clerk's
components and backend; this app builds everything around them and keys its own data by the Clerk user id.

## Map of the flow

| Rivet item | Implementation | Where |
|---|---|---|
| 1 Landing, 2 public pages | Static HTML: `/`, `/explore`, `/pricing` (Free + Team + Scale), `/about`, `/contact`, `/docs`; every page ends with Sign up / Log in | `public/landing/*.html`, rewrites in `next.config.mjs` and `src/middleware.ts` |
| 3.1 Sign up, plan banner | Clerk `<SignUp>`; `?plan=` shows a banner and remembers the plan in a cookie for Billing | `src/app/sign-up`, `PlanBanner` |
| 3.2 Log in | Clerk `<SignIn>`; Google/GitHub appear if enabled in the Clerk dashboard | `src/app/sign-in` |
| 3.2 Reactivate and log in | A deactivated user signs in, is sent to `/reactivate`, and presses "Reactivate and log in" | `(gate)/reactivate` |
| 4 Email verification | **Covered by Clerk.** An unverified primary email gets a notice instead of the app (`VerifyEmailNotice`); API keys need a verified email | `resolveAccount()` |
| 4 OTP / 2FA, recovery codes, emailed codes | **Covered by Clerk** (authenticator, backup codes, email code, passkeys). No custom TOTP tables | Security page opens the Clerk profile dialog |
| 4 OAuth | **Covered by Clerk** | Clerk dashboard |
| 4 Password recovery | **Covered by Clerk** hosted flow; Clerk revokes sessions | Clerk |
| 5 Onboarding (4 steps, forced) | 1 Profile (name, organization, title), 2 Preferences (standards, theme, notifications), 3 Configuration (industry, region, due days, safety-critical window), 4 Launch checklist; progress stored on our `User` row | `(gate)/onboarding`, `src/lib/flow/onboarding.ts` |
| 6 Dashboard | Quick actions, launch checklist, plan usage meters, recent audit activity, plus the existing quality KPIs | `(app)/dashboard`, `DashboardFlowPanel` |
| 7 Sections | Dashboard, Complaints (intake, triage), Investigations, CAPAs, Audit trail, Regulatory settings (all existing), plus Notifications, Messages, Profile | `(app)/*` |
| 8 Account settings | Name, title, language, time zone, theme, notification choices | `/account` |
| 8 Billing (simulated) | Free / Team / Scale, upgrade, switch, cancel and resume at period end, simulated cards (brand + last four only), invoices | `/billing`, `src/lib/flow/billing.ts` |
| 8 Security | Password, 2FA, connected accounts and sessions via the Clerk dialog; own API keys (create once-visible, revoke) | `/security` |
| 8 Help and support | Searchable articles, support request form, threads with reply/close/reopen | `/help`, `/messages` |
| 9 Logout | Clerk `UserButton` / `SignOutButton` | Navbar, settings |
| 9 Deactivation | Typed `DEACTIVATE` + Clerk re-authentication; sets `isActive=false`, API keys stop, Clerk sessions revoked (needs secret key), data kept | `POST /api/v1/account/deactivate` |
| 9 Deletion | Typed account email + Clerk re-authentication; deletes the user, organizations where they are the only member (with all complaints, investigations, CAPAs, audit), keys, billing, support; then the Clerk user via the backend API | `POST /api/v1/account/delete`, `src/lib/flow/lifecycle.ts` |

### Rules block

| Rule | Enforced by |
|---|---|
| Logged out on a protected page -> login, then back | Middleware (`auth.protect()` adds `redirect_url`; Clerk returns the user) |
| Unfinished onboarding redirects every page | `(app)/layout.tsx` via `gateFor()` (needs the database, so a layout rather than the edge middleware) |
| Logged in on login/signup -> dashboard | Middleware `decideRoute()` |
| Unknown address -> dashboard (in) or login (out) | Middleware `decideRoute()`, plus `[...rest]` catch-all page |
| API keys and email codes need a verified email | Session needs a Clerk-verified primary email; `createApiKey` also checks |
| Destructive actions need confirmation | No password exists in this app, so: typed confirmation plus Clerk re-authentication (`has({ reverification: 'strict' })`, prompted client side by `useReverification`) |

## Data model additions (migration `prisma/migrations/1_account_flow`)

- `User`: `clerkId` (unique), `onboardedAt`, `onboardingStep`, `prefs` (JSON), `deactivatedAt`; `passwordHash` is now optional (Clerk users have none; seeded demo users keep theirs).
- New tables: `ApiKey` (SHA-256 hash only), `Subscription`, `PaymentCard`, `Invoice`, `Notification`, `SupportThread`, `SupportMessage`.
- The migration is additive and back-fills `onboardedAt` for existing users so they skip onboarding.
- `0_baseline` is the pre-flow schema (the repo had no migrations). On an existing database that was built with `db push`, mark it applied first: `prisma migrate resolve --applied 0_baseline`, then `prisma migrate deploy`. `.gitignore` previously ignored migration SQL; it now tracks it.

## Identity mapping

`resolveAccount()` (`src/lib/auth/session.ts`): Clerk user id -> our `User` (by `clerkId`; otherwise linked by verified email for seeded users; otherwise provisioned: new user + own Organization with the ADMINISTRATOR role + Free subscription). `getSession()` returns null for inactive users, so deactivated accounts and their API keys stop working at once. Routes may also be called with `Authorization: Bearer sw_...` (API keys); account-management routes accept browser sessions only.

## API keys and API

`Authorization: Bearer sw_<key>` works against every `/api/v1` data route (for example `POST /api/v1/intake`). Keys are created and revoked at `/security` or `GET/POST /api/v1/account/api-keys`, `DELETE .../api-keys/:id`. The key is shown once.

## Plans (simulated, usage limits only)

| | Free | Team ($49) | Scale ($199) |
|---|---|---|---|
| Complaints per 30-day period | 25 | 250 | 2,500 |
| AI analysis runs | 100 | 2,000 | 20,000 |
| Active API keys | 2 | 10 | 50 |

Enforced: complaint allowance on `POST /complaints` and `POST /intake` (HTTP 402), API-key cap. AI-run counts are displayed but not blocked. No feature is gated. No payment provider exists; card numbers are never stored.

## Security notes

- Credentials, sessions, 2FA and recovery are Clerk's. Keys are read from the process environment only (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`). Without them the public pages work, protected pages redirect to `/sign-in`, which shows a setup notice, and the API returns 401.
- State-changing `/api` calls with cookies must be same-origin (middleware); Clerk cookies are SameSite.
- In-process rate limits (`src/lib/flow/rate-limit.ts`) cover API-key creation, cards, support, deactivation and deletion. Counters are per server instance; use a shared store on multi-instance or serverless hosting. Sign-in throttling is Clerk's.
- Deletion runs in one transaction and calls the Clerk delete inside it, so a Clerk failure rolls the database back. A user who still leads investigations/CAPAs or holds approvals in an organization with other members is refused (409) because those records must stay for the audit trail; an administrator must reassign them first.
- `prisma/seed.ts` still wipes all tables (existing behaviour). Do not run it against a database with real accounts.

## Deviations and drops

- Own sign-up/login/verification/OTP/OAuth/recovery/session-list screens are not built: Clerk covers them. Dev mail outbox not needed (Clerk sends mail).
- Onboarding "role" is job title; the access role stays the ADMINISTRATOR of the user's own organization (seeded users keep their roles). Onboarding step 3 settings are stored on the organization (`settings`) but the intake engine does not read the due-days/window values yet.
- Section mapping: Projects -> Complaints / Investigations / CAPAs; Products/Add-ons, Files and Analytics are dropped (attachments live on complaints, the dashboard and reports cover analytics). Explore is marketing-only.
- Theme and language are stored, not applied to the UI. App paths stay at the root (no `/app` prefix).
- Layout-level gates run on full navigations; the API enforces `isActive` on every call regardless.

## Running the tests locally

Use a scratch database on local Postgres and override both URLs so no remote database is touched:

```bash
createdb sortwise_flow_scratch
export SCR="postgresql://<you>@localhost:5432/sortwise_flow_scratch"
DATABASE_URL=$SCR npx prisma migrate deploy
DATABASE_URL=$SCR npx tsx prisma/seed.ts
DATABASE_URL=$SCR TEST_DATABASE_URL=$SCR npx vitest run
dropdb sortwise_flow_scratch
```

`tests/flow-rules.test.ts` (no database) covers the rules block, plans, cards, limiter. `tests/account-flow.test.ts` covers provisioning, onboarding, billing, plan limits, API keys, deactivation and deletion. There is no e2e/browser suite in this repo; the Clerk-hosted screens and re-authentication prompt were not exercised.
