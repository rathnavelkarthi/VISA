# Phase 14 Plan: Embassy Calendar & WhatsApp Simulator

Add an embassy appointment calendar (VFS, biometrics, interview) and a simulated WhatsApp messaging surface so case managers can schedule key dates and nudge applicants about missing checklist items with deep-link uploads back to `/portal/[caseId]`. Strictly simulated — no external APIs.

## Scope of Work

- **Database Schema Upgrades** (`src/lib/db.ts`):
  - Add `Appointment` interface: `id`, `case_id`, `type: 'vfs' | 'biometrics' | 'interview'`, `scheduled_at: string` (ISO), `location: string`, `status: 'scheduled' | 'attended' | 'missed'`, `notes?: string`.
  - Add `WhatsappMessage` interface: `id`, `case_id`, `applicant_phone`, `template_id`, `body`, `sent_at: string` (ISO), `simulated: true`.
  - Extend `VCMSDB` with `appointments: Appointment[]`, `messages: WhatsappMessage[]`, and CRUD helpers (`addAppointment`, `updateAppointment`, `listAppointmentsByMonth(yyyymm)`, `addMessage`, `listMessages`, `listMessagesByCase`).
  - Seed 4-6 sample appointments across existing cases and 2 sample messages.

- **Embassy Calendar** (`src/app/calendar/page.tsx`):
  - Monthly grid (7-col, 6-row) with prev/next month navigation; current month default.
  - Appointment chips color-coded per type — VFS `m-blue`, Biometrics `m-red`, Interview `m-purple` (BMW M tokens).
  - Click empty date → "Add Appointment" modal (case picker, type, time, location, notes); POST to `/api/calendar`.
  - Click chip → details popover with Reschedule / Mark Attended / Mark Missed / Cancel actions.
  - Top toolbar: filter by appointment type and case status; "Generate Pending Reminders" button.

- **WhatsApp Simulator** (`src/app/messages/page.tsx`, `src/lib/whatsapp-templates.ts`):
  - Template library constant: `PASSPORT_PENDING`, `BANK_STATEMENT_PENDING`, `APPOINTMENT_REMINDER`, `INTERVIEW_PREP`, `BIOMETRICS_REMINDER` — each with `{id, name, body}` using `{{applicant_name}}`, `{{missing_docs}}`, `{{appointment_date}}`, `{{portal_link}}` tokens.
  - Two-column layout: left = template library + case picker + live preview (tokens resolved against case + `${BASE_URL}/portal/${case_id}`); right = sent-message log table (case, template, sent_at, body excerpt).
  - "Send Simulated Message" button → POST `/api/messages/send` → appends to `VCMSDB.messages` and refreshes log.
  - "Generate Pending Reminders" action scans appointments within 48h whose case still has missing checklist items, then auto-creates one `APPOINTMENT_REMINDER` + one document-pending message per case.

- **API Routes**:
  - `src/app/api/messages/send/route.ts` — `POST` body `{case_id, template_id, overrides?}`; resolves tokens, stores `WhatsappMessage`, returns the record.
  - `src/app/api/calendar/[month]/route.ts` — `GET` returns appointments where `scheduled_at` falls in `YYYY-MM`; `POST` (on `/api/calendar`) creates appointment with Zod validation in `src/lib/validators.ts`.
  - `src/app/api/messages/pending-reminders/route.ts` — `POST` runs the 48h sweep and returns generated message ids.

- **Navigation** (`src/components/sidebar.tsx`): Add "Calendar" (calendar icon, `/calendar`) and "Messages" (message-circle icon, `/messages`) entries beneath existing CRM link.

- **UI Styling — BMW M-Design constraints**: Use existing M tokens (`m-blue`, `m-red`, `m-purple`, `m-dark`, `m-silver`); cards `rounded-2xl border border-m-silver/20 bg-m-dark/60`; monospaced timestamps; no emojis; chip text uppercase tracking-wide.

## Verification Tasks

- [ ] `npm run lint` and `npm run build` pass.
- [ ] Visiting `/calendar` renders current month grid with seeded appointments color-coded by type.
- [ ] Clicking an empty date opens Add Appointment modal; submitting creates record visible after refresh.
- [ ] Clicking an appointment chip opens detail popover; Reschedule and status changes persist in `VCMSDB`.
- [ ] `GET /api/calendar/2026-06` returns only June 2026 appointments as JSON.
- [ ] `/messages` lists 5 templates; selecting one with a case shows preview with `{{portal_link}}` resolved to `/portal/{caseId}`.
- [ ] "Send Simulated Message" appends a row to the log and persists via `GET /api/messages` style listing.
- [ ] "Generate Pending Reminders" creates messages for cases with appointments inside 48h and unchecked checklist items.
- [ ] Sidebar shows Calendar and Messages links, both active-state styled per existing pattern.
- [ ] No external network calls — all messaging clearly marked `simulated: true`.
