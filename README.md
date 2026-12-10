# Subnex

Subscription management for growing companies: track every software subscription, licence, renewal and spend in one place.

Built with Next.js (App Router), TypeScript and Tailwind CSS from the Subnex Figma design. Data is mocked for now: sign-up details are kept in the browser, any 6-digit email code is accepted, and there is no real backend yet.

## Screens
- `/` — sign in. Any valid email and a password of 8+ characters go to the dashboard.
- `/get-started` — choose to create a company or join one.
- Create a company: `/create/account` → `/create/verify` → `/create/company` → `/create/setup` (the 4-step onboarding) → `/create/invite` → dashboard.
- Join a company: `/join/account` → `/join/verify` → `/join/company`, then `/join/waiting` (request approval), `/join/code` (code `ACME-4821`) or `/join/invite` (invite link) → `/join/role` → dashboard.
- `/onboarding` — 4-step onboarding (role, team size, subscriptions, goals) with a live preview that reacts to your answers.
- `/dashboard` — company overview: KPIs, subscription status, spend trend, top spend apps, renewals, activity and quick actions. Your onboarding goals show as a "Your focus" strip.

## Run locally
```bash
npm install
npm run dev
```
Then open http://localhost:3000.
