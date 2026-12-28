# Spendora AI

AI-powered personal money companion for students and young adults: transactions, budgets, savings goals, bills, reports, and **Spendora Buddy** — a coach that answers from *your own* records.

**Stack:** React 19 + Vite + Tailwind 4 · Supabase (Auth + Postgres + Row Level Security) · Vercel (static site + `/api` serverless functions) · Gemini (optional).

---
## 1. Why your Vercel site showed `404 NOT_FOUND` (audit result)

I could not log in to your Vercel account, so I audited the code instead. Findings:

| Finding | Effect |
|---|---|
| The old project had **no `vercel.json`**, no SPA fallback | Opening any route other than `/` (or refreshing) gives 404 on Vercel. |
| The backend was an **Express server (`server.ts`)** that Vercel does not run | `/api/*` could never work on Vercel. |
| Data lived in **localStorage**, no real login, no database | Nothing was saved to a real backend. |
| The `build` produced `dist/` correctly | Output directory is `dist` ✔ |

**Fixed here:** `vercel.json` (Vite preset, `dist`, SPA rewrites) and the AI backend rewritten as Vercel functions in `/api` (the same code also runs locally through `server.ts`).

If you still see 404 after deploying, check these in Vercel → Project → Settings:
1. **Git** → correct repository & branch connected.
2. **General → Root Directory** → the folder that contains `package.json` (leave blank if it's the repo root).
3. **Build & Output** → Framework **Vite**, Build `npm run build`, Output `dist`.
4. **Deployments** → latest one says *Ready* (open "Build Logs" if it failed).
5. **Domains** → the domain is attached to *this* project.

## 2. Setup (about 15 minutes)

### Step A — Supabase (database + login)
1. Create a free project at supabase.com.
2. **SQL Editor → New query** → paste all of `supabase/migrations/001_init.sql` → **Run**. (Safe to run again.)
3. **Project Settings → API**: copy the *Project URL* and the *publishable* (anon) key.
4. **Authentication → URL Configuration**: set *Site URL* to your Vercel URL (and add `http://localhost:3000` under Redirect URLs). This makes password-reset emails work.
5. (Optional, easier testing) **Authentication → Providers → Email**: turn off *Confirm email*.

### Step B — Run locally
```bash
npm install
cp .env.example .env      # then fill in the two VITE_SUPABASE_* values (and GEMINI_API_KEY if you have one)
npm run dev               # http://localhost:3000
```
Open **Settings → Diagnostics → Run connection test** to confirm the database is really connected.

### Step C — Deploy on Vercel
1. Push this folder to GitHub, import it in Vercel.
2. **Settings → Environment Variables** add: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and optionally `GEMINI_API_KEY`, `GEMINI_MODEL`.
3. Redeploy. Open the site → sign up → Settings → Diagnostics.

> Never put a Supabase *service_role* key or the Gemini key in a `VITE_` variable — those are public in the browser. This app never needs the service-role key.

## 2b. Update 2 setup (auto-logged bills, email reminders)
1. Supabase → **SQL Editor** → run `supabase/migrations/002_auto_log_and_email.sql` (once).
2. **Install on phone:** nothing to set up. Open the deployed site on your phone → Settings → *Install on your phone*.
3. **Email reminders (optional):**
   - Create a free account at resend.com and make an API key. (Without your own domain, Resend only lets you email your own address — fine for testing.)
   - Supabase → Project Settings → API → copy the **service_role** key. It is very powerful: put it ONLY in Vercel env vars, never in `.env` files you commit, never with a `VITE_` prefix.
   - In Vercel add: `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, `CRON_SECRET` (any long random text). Redeploy.
   - A daily job (`vercel.json` → `crons`) emails users who switched on *Settings → Email reminders*. Check **Settings → Diagnostics**.

## 3. How the AI coach stays honest
1. You ask a question. The browser sends your login token to `/api/coach`.
2. The server reads **your** rows only (database Row Level Security), fresh on every question — so answers reflect what you added a second ago.
3. Gemini is given **tools** (spending totals, transactions search, budgets, goals, bills, comparisons, "can I afford this"). Our code runs them; **Gemini never does the maths**.
4. Gemini writes the answer. Then `src/lib/server/verify.js` **checks every number** in it against what the tools returned. One correction round is allowed.
5. If a number still cannot be verified, the invented answer is **thrown away** and calculated facts + rule-based tips are shown instead.
6. Verified answers show "✓ Numbers checked against your records" and a "what I looked at" list.

Setup: put `GEMINI_API_KEY` (from aistudio.google.com/apikey) in `.env` / Vercel. Then **Settings → Diagnostics → Run connection test**: the *AI live test* line makes a real call. If your `GEMINI_MODEL` name is wrong or retired, Spendora finds a working Gemini "flash" model automatically and tells you which to set. Each user is limited to `COACH_DAILY_LIMIT` questions per day (default 100). You can switch Buddy's access off in **Settings → Privacy**.

## 4. Project map
```
api/            coach.js, health.js          Vercel functions (also used by server.ts locally)
src/lib/        calc.js (all money math), coachLogic.js, csv.js, pdf.js, validate.js
src/context/    Auth, Data (all Supabase calls), Coach, Theme, Toast
src/pages/      Dashboard, Transactions, Budgets, Goals, Bills, Coach, Reports, Learn, Settings, Auth
supabase/       migrations/001_init.sql, tests/ (security tests)
tests/          calc.test.js  → npm test
```

## 5. Tests
- `npm test` — 12 unit tests for calculations, CSV import, validation, coach facts.
- `supabase/tests/` — run against a local Postgres to prove Row Level Security: user B cannot read, change or reference user A’s rows.

## 6. Honest limits
- **Reminders** show on the Home screen, and can be emailed once the email setup above is done. There is no phone push notification.
- **Auto-logged bills** are added when you open the app on or after the due date (not while it is closed).
- **SMS:** a website cannot read your inbox. You paste messages yourself (Add → *Paste a bank SMS*); OTP messages are skipped. CSV import also works.
- **Deleting your login** isn’t in the app (needs a server admin key). “Delete all my data” is.
- Accounts load up to 20,000 transactions.
