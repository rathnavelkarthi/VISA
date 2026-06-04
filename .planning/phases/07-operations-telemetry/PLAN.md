# Phase 7 Plan: Operations Telemetry

This phase implements a dedicated dashboard view `/telemetry` to display operational performance and officer workloads.

## Scope of Work
- Create a new Next.js client-side route `/telemetry`.
- Wire up Sidebar links to support navigation to `/telemetry`.
- Render metrics for:
  - Average document review times.
  - Failure/rejection rate breakdown by country checklist.
  - Active officer file loads.
- Construct flat CSS bar charts adhering to M-design aesthetics.
- Provide key operational KPI summary cards (Avg speed, fail rate, processed count, accuracy).

## Verification Tasks
- [ ] View Sidebar -> check link to Telemetry is present.
- [ ] Click link -> loads `/telemetry` dashboard.
- [ ] Check KPI stats cards display correct telemetry counts.
- [ ] Verify average document review times and country rejection rates display as responsive, flat horizontal CSS bar charts.
- [ ] Verify officer workloads display file counts and progress bars.
