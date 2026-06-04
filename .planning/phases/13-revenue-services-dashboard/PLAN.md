# Phase 13 Plan: Financial Revenue & Services Dashboard

Build INR-denominated revenue analytics and an agent referral network module on top of the in-memory `VCMSDB`. Surface monthly application revenue, approvals, success rate, and volumes via a `/revenue` dashboard, and operationalize the partner agent network (Chennai, Bangalore, Hyderabad, Delhi, etc.) with referral/commission tracking at `/agents`. Wire both into the BMW M-Design sidebar.

## Scope of Work

- **Database Schema Upgrades** (`src/lib/db.ts`, `src/lib/validators.ts`):
  - Extend `Case` interface with `fee_amount: number` (INR) and `revenue_recognized: boolean`.
  - Add `Agent` interface: `{ id: string; name: string; city: 'Chennai'|'Bangalore'|'Hyderabad'|'Delhi'|string; commission_rate: number; contact: string; created_at: string }`.
  - Add `Referral` interface: `{ id: string; agent_id: string; applicant_id: string; case_id: string; commission_amount: number; paid: boolean; referred_at: string }`.
  - Seed `VCMSDB` with ~6 agents across the 4 cities and ~20 referrals; backfill `fee_amount` on existing cases (range ₹85,000–₹1,50,000).

- **Revenue Dashboard** (`src/app/revenue/page.tsx`, `src/app/api/revenue/metrics/route.ts`):
  - `GET /api/revenue/metrics?month=YYYY-MM` returns `{ apps_count, revenue_inr, approvals, success_rate, monthly_trend: [{month, revenue, apps}], top_countries: [{country, apps, revenue}] }`.
  - KPI cards (rounded-none, M-tricolor accents): "APPS THIS MONTH" (86), "REVENUE" (₹8,75,000), "APPROVALS" (71), "SUCCESS RATE" (82%).
  - Monthly trend bar chart (svg or recharts) for last 6 months and top-5 countries table sorted by revenue.

- **Agent Network Module** (`src/app/agents/page.tsx`, `src/app/api/agents/route.ts`, `src/app/api/agents/[id]/referrals/route.ts`):
  - Agent list table: name, city, commission_rate, total referrals, total commission, unpaid balance.
  - "ADD AGENT" form (uppercase labels) posting to `POST /api/agents`.
  - Expandable per-agent referral table via `GET /api/agents/[id]/referrals` with totals row and paid/unpaid toggle.

- **UI Styling**: BMW M-Design — dark canvas (`bg-zinc-950`), `uppercase tracking-wider`, `rounded-none`, M-tricolor strip (blue/violet/red) on KPI cards and table headers; INR formatting via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

- **Sidebar** (`src/components/sidebar.tsx`): add "REVENUE" link (→ `/revenue`) and "AGENT NETWORK" link (→ `/agents`) under Operations group.

## Verification Tasks

- [ ] `src/lib/db.ts` exports `Agent`, `Referral`, and seeded arrays; existing cases carry `fee_amount` + `revenue_recognized`.
- [ ] `GET /api/revenue/metrics?month=2026-06` returns valid JSON with all 6 fields and non-empty `monthly_trend`.
- [ ] `/revenue` renders 4 KPI cards with INR-formatted values, monthly bar chart, and top-countries table.
- [ ] `POST /api/agents` creates a new agent and persists into `VCMSDB.agents`.
- [ ] `GET /api/agents/[id]/referrals` returns referrals with totals (sum of commission, count, unpaid sum).
- [ ] `/agents` shows agent table, add-agent form, and per-agent referral drawer/section.
- [ ] Sidebar shows "REVENUE" and "AGENT NETWORK" links navigating correctly.
- [ ] All new UI uses `rounded-none`, uppercase headings, M-tricolor accent, dark canvas — matches `/telemetry` styling.
- [ ] `npm run build` succeeds with no TypeScript errors.
