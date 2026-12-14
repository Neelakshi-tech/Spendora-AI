# Spendora AI — Track. Understand. Grow.

Spendora AI is a futuristic personal expense tracker and intelligent spending companion built with React, Vite, Tailwind CSS, React Router, Recharts, Lucide React, and Framer Motion.

## Brand Identity & Visual Assets

- **Tagline**: `Track. Understand. Grow.`
- **Original SVG Logo Suite** (`public/assets/`):
  - `logo.svg` & `logo-dark.svg` — Main Spendora AI logo with wordmark
  - `logo-light.svg` — Light-background logo with wordmark
  - `logo-icon.svg` — Standalone geometric app icon
  - `favicon.svg` — Browser favicon
- **3D Robot Companion Mascot** (`public/assets/`):
  - `spendora-bot.png`, `spendora-bot-md.png`, `spendora-bot-sm.png` — Consistent transparent renders used across the Dashboard hero, AI Assistant hero & chat states, Sidebar companion card, Empty states, and floating widget.
- **Futuristic Backgrounds** (`public/assets/backgrounds/`):
  - `grid-pattern.svg` & `ambient-waves.svg`

## Core AI & Financial Capabilities

- **AI Expense Assistant**: Natural-language expense entry (`"I spent 250 rupees on lunch today."`) with automatic amount, category, date, and description extraction, clarification prompts for ambiguous inputs, and user confirmation before saving.
- **Your Money, Decoded (AI Spending Insights)**: Plain-English insights backed strictly by calculated transaction figures (top category, weekend vs weekday comparison, month-over-month category shifts, and daily averages).
- **Smart Budget Coach**: Supportive pace analysis, utilization tracking, and practical optional suggestions with clear explanations.
- **Unusual Spending Detection**: Compares transactions, categories, and daily totals against historical patterns with dismissible alerts and safe insufficient-data handling.
- **Spendora AI Assistant**: Conversational assistant answering questions from your real transaction and budget records in Local Smart Mode (with a clean `callExternalAIProxy` hook for connecting a secure backend API later).
- **Full Expense & Budget Suite**: Dashboard KPIs and charts (`7D`, `30D`, `3M`), full transaction search/filter/sort/pagination/CSV export, category-wise budgets, custom categories, notification alerts, and Dark/Light themes.

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```


## Brand update

The product is branded as **Spendora AI**. The app uses one original cute 3D robot mascot consistently across large, medium and small UI placements. The generated transparent mascot assets are stored in `public/assets/`.

## Transaction message import status

The current React web application does **not** read a phone's SMS inbox automatically. It supports the existing transaction-entry workflows; any future Android SMS integration must be built as a separate Android component, request only eligible permissions, obtain explicit consent, process only relevant financial alerts, and comply with Google Play policy. Do not treat SMS auto-reading as implemented in this web build.

## Student-first product update

- Removed the separate Insights destination from the main navigation; core spending feedback remains available in the dashboard and AI Coach.
- Simplified navigation labels to everyday language and reduced the primary destinations to Dashboard, My spending, My plan, Bills & lists, AI Coach, and Settings.
- Added a shareable monthly money summary that can be shared, copied, or saved as a text file for parents.
- Added a Student Life workspace for locally saved hostel, mess, recharge, travel and other payment reminders, plus a college essentials checklist.
- Reworked the entry screen into a profile setup flow and added a custom Spendora app mark.
- Updated the light theme to a warm cream palette and retained the animated robot companion and AI Coach entry points.

## Prototype limitations to understand before launch

- The profile setup currently stores a profile in this browser only. It is not production authentication, does not securely create an online account, and does not sync across devices. A real launch needs an authentication provider, database, server-side authorization, privacy policy and account deletion flow.
- Student Life reminders and shopping items are stored in this browser's local storage. They are not cloud-synced and do not trigger reliable background notifications when the browser is closed.
- This is a web app. It cannot silently read the phone's full SMS inbox. Automatic bank-message parsing requires a separate Android implementation and Google Play policy review/approval for the applicable SMS-based money-management exception. Until then, use manual transaction entry/import. Never request broad SMS access without the required approval and clear user disclosure.
- AI Coach requires a valid `GEMINI_API_KEY` in the server environment. If no key is configured, the app remains in demo/local mode.


## Data, accounts and banking integration — current status

This ZIP is a runnable development prototype, not yet a production multi-user financial service. Expense records and student-life reminders currently use browser-local storage; they are not stored in a hosted database and do not sync between devices. The Express server provides the AI API layer, but secure registration/login, server-side user isolation, hosted database migrations, backups, account recovery and production deployment still need to be implemented and tested before charging users.

Automatic bank SMS reading is **not included**. A browser app cannot access the phone's SMS inbox. This requires a separately developed Android app/component, a clear opt-in flow, minimal on-device parsing, a manual import fallback, and approval for any restricted SMS permissions required by the distribution platform. Never upload full message inboxes or collect OTPs, PINs, card details or bank passwords.

AI-generated guidance depends on a valid `GEMINI_API_KEY` configured on the server. Without it, local calculations and non-AI features remain available. All balances, totals, category summaries and affordability calculations should remain deterministic code; AI should explain those calculated results rather than invent financial figures.
