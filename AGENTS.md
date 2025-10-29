<!-- senior-loop -->
# Sortwise
Sortwise is a quality-complaint management application. It records complaint intake, extraction confirmation, triage, related-case review, investigations, CAPAs, verification, state transitions, exports, audit events, and reports.

## Stack
Next.js, React, Prisma, Tailwind CSS, TypeScript, Vitest

## Run locally
```bash
npm install
cp -n .env.example .env   # then fill it in
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Check your work
```bash
npm test
npm run lint
# focused: test:coverage
```
Check which database the tests use before running them, and never point them at data you want to keep.

## Layout
- `prisma/`
- `src/`: app, components, lib, modules
- `tests/`

## Rules
- Before writing code, explain your plan in plain English and wait for my OK.
- Make small changes: one slice a user can do end to end, readable in about two minutes.
- Never delete or rewrite files I did not mention.
- No new libraries, and no changes to stored data shapes, without asking.
- If the same bug survives two fixes, stop and tell me what you learned so I can restart clean.
- Money and quantities are stored as integer minor units (`amountCents`). Keep each column's type and never do this math in floating point.
- In your summary, point me to every changed line that touches money, deletes or reshapes data, controls access, or sends data outside the app.

## Done means
Tests and typecheck pass where the project has them, and I have opened the page and seen it work.
