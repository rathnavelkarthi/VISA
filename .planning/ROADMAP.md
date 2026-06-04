# Roadmap: VisaFlow AI

## Overview

This roadmap defines the implementation of VisaFlow AI, an internal visa case processing and document intelligence system. The execution moves from building the core relational database and document upload center, to establishing the LLM-driven OCR extraction engine, and finally layered validation rules for risk analysis.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Foundation & Document Center** - Establish database, CRUD, and secure document upload/preview. (completed 2026-06-03)
- [x] **Phase 2: Intelligent OCR & Verification** - Implement LLM-based OCR extraction and correction logs UI. (completed 2026-06-03)
- [x] **Phase 3: AI Validation Engine & Risk Scoring** - Establish compliance rule checks and unified case risk scores. (completed 2026-06-03)
- [x] **Phase 4: OCR Canvas Overlays** - Implement interactive bounding boxes overlaid on mock document templates with scroll-focus bindings. (completed 2026-06-03)
- [x] **Phase 5: AI Action Triggers** - Add automated "Request Correction" buttons and dialog custom messages templates. (completed 2026-06-03)
- [x] **Phase 6: Configurator Upload Portal** - Create a secure client-facing page `/portal/[caseId]` with mock upload processing animation states. (completed 2026-06-03)
- [x] **Phase 7: Operations Telemetry** - Add a Telemetry page with CSS bar charts for review times, reject rates, and agent workloads. (completed 2026-06-03)
- [x] **Phase 8: Audit Trails** - Log system actions chronologically and expose a terminal-style timeline in case details. (completed 2026-06-03)
- [x] **Phase 9: Lead CRM & Pipeline Board** - Kanban board pipeline management for applicant files and lead states. (completed 2026-06-03)
- [x] **Phase 10: AI Eligibility & Country Recommendations** - Lead profiling questionnaire and recommendation engine. (completed 2026-06-03)
- [ ] **Phase 11: Travel History & AI Refusal Analyst** - Stores entry/exit dates and analyzes visa rejection documents. (pending)
- [ ] **Phase 12: Cover Letter & Interview Preparation Generators** - Auto-compiles cover letters and interview prep tools. (pending)
- [ ] **Phase 13: Financial Revenue & Services Dashboard** - Dashboards for agent referrals, sales volumes, and post-landing services tracking. (pending)
- [ ] **Phase 14: Embassy Calendar & WhatsApp simulator** - Tracks VFS appointments and triggers simulated WhatsApp reminders. (pending)

## Phase Details

### Phase 1: Foundation & Document Center
**Goal**: Set up the Supabase database schema, RLS policies, applicant/case CRUD, and secure document upload/preview.
**Depends on**: Nothing (first phase)
**Requirements**: [APPL-01, APPL-02, APPL-03, APPL-04, REQ-01, REQ-02, DOC-01, DOC-02, DOC-03]
**Success Criteria**:
  1. Visa Officer can create, update, and search applicant profiles.
  2. Dynamic checklist is generated automatically when selecting country and visa type.
  3. Visa Officer can upload PDF/images up to 10MB and preview them side-by-side with checklist status controls.
**Plans**: 3 plans

Plans:
- [ ] 01-01: Database Schema setup and Supabase storage configurations.
- [ ] 01-02: Dashboard layouts, Applicant/Case CRUD screens.
- [ ] 01-03: Document Upload center and side-by-side PDF preview UI.

### Phase 2: Intelligent OCR & Verification
**Goal**: Integrate LLM-based OCR extraction and a side-by-side review UI with audit corrections history logs.
**Depends on**: Phase 1
**Requirements**: [OCR-01, OCR-02, OCR-03, OCR-04]
**Success Criteria**:
  1. System extracts critical fields automatically from Passports, Bank Statements, Salary Slips, and ITRs.
  2. Document Reviewer can view extracted fields side-by-side with the uploaded file.
  3. Document Reviewer can correct OCR mistakes and save changes, generating an audit log entry in the database.
**Plans**: 2 plans

Plans:
- [ ] 02-01: Next.js edge API route for structured OCR extraction using LLM.
- [ ] 02-02: OCR Correction Form and corrections log audit database schema.

### Phase 3: AI Validation Engine & Risk Scoring
**Goal**: Implement AI-driven rule validation (passport expiry, statement age, fuzzy name mismatch, large transaction spikes) and aggregate them into a case risk score.
**Depends on**: Phase 2
**Requirements**: [VAL-01, VAL-02, VAL-03, VAL-04, VAL-05]
**Success Criteria**:
  1. System automatically flags expired passports, old bank statements, and mismatched names.
  2. System flags suspicious transaction trends (large deposits > 200% average balance).
  3. Visa Officer can view a unified Case Risk Score (Low, Medium, High, Critical) with a summary notes panel.
**Plans**: 2 plans

Plans:
- [ ] 03-01: Compliance rules check API and fuzzy name matching scoring algorithm.
- [ ] 03-02: Unified Risk Dashboard and Case Notes feedback panel.

### Phase 4: OCR Canvas Overlays
**Goal**: Implement interactive bounding boxes overlaid on mock document templates with scroll-focus bindings in the document preview panel.
**Depends on**: Phase 2
**Requirements**: [OCR-05, OCR-06]
**Success Criteria**:
  1. Clicking a field in the OCR sidebar highlights and scrolls to the absolute-positioned overlay box on the mock document.
  2. Clicking an overlay box on the document focuses the corresponding input field in the sidebar.
**Plans**: 1 plan
- [ ] 04-01: Build SVG/div document canvas overlays with click-focus bidirectional handlers.

### Phase 5: AI Action Triggers
**Goal**: Add automated "Request Correction" buttons and dialog message customizers for flagged documents.
**Depends on**: Phase 3
**Requirements**: [VAL-06, VAL-07]
**Success Criteria**:
  1. Officer can click "Request Correction" next to a compliance warning to open a pre-filled client email dialog.
  2. Submitting the request logs a note and creates an audit trail event.
**Plans**: 1 plan
- [ ] 05-01: Dynamic notification modal and email generator.

### Phase 6: Configurator Upload Portal
**Goal**: Create a client-facing upload page with visual progress tracking.
**Depends on**: Phase 1
**Requirements**: [PORT-01, PORT-02]
**Success Criteria**:
  1. Applicant can open `/portal/[caseId]` to see a clean checklist of missing/rejected documents.
  2. Applicant can drag-and-drop/upload files and see active status updates ("Scanning...", "Verifying...", "Success").
**Plans**: 1 plan
- [ ] 06-01: Build client route /portal/[caseId] with animated upload pipeline simulation.

### Phase 7: Operations Telemetry
**Goal**: Add a Telemetry dashboard view displaying pipeline performance and workloads.
**Depends on**: Phase 1
**Requirements**: [TEL-01, TEL-02]
**Success Criteria**:
  1. User can view average document review times and rejection rates as flat metric bar charts.
  2. User can monitor officer workloads and throughput counts.
**Plans**: 1 plan
- [ ] 07-01: Add Telemetry stats page and SVG metric charts.

### Phase 8: Audit Trails
**Goal**: Log system actions chronologically and expose a terminal-style timeline.
**Depends on**: Phase 1
**Requirements**: [AUD-01, AUD-02]
**Success Criteria**:
  1. Crucial changes log events (creation, upload, approval, correction) with user IDs and timestamps.
  2. Officer can read the timeline in the Case Details screen.
**Plans**: 1 plan
- [ ] 08-01: Integrate central AuditTrail system and timeline component view.

### Phase 9: Lead CRM & Pipeline Board
**Goal**: Create a Kanban board pipeline view showing leads by status with full drag-and-drop transitions.
**Depends on**: Phase 1
**Requirements**: [CRM-01, CRM-02]
**Success Criteria**:
  1. User can drag and drop lead cards across columns to update database state.
**Plans**: 1 plan
- [ ] 09-01: Build interactive Kanban board page and CRM pipeline database storage.

### Phase 10: AI Eligibility & Country Recommendations
**Goal**: Implement an eligibility profile form and scoring algorithm with strengths, weaknesses, and country ease ratings.
**Depends on**: Phase 3
**Requirements**: [EVAL-01, EVAL-02, EVAL-03]
**Success Criteria**:
  1. Running the checker prints a percentage score and ranked ease recommendations.
**Plans**: 1 plan
- [ ] 10-01: Build Eligibility form, AI recommendation results pane, and Ranked country selector.

### Phase 11: Travel History & AI Refusal Analyst
**Goal**: Track previous travel records and parse refusal letters to suggest resolutions.
**Depends on**: Phase 2, Phase 3
**Requirements**: [REJ-01, REJ-02]
**Success Criteria**:
  1. Refusal uploader extracts grounds and details corrective steps.
**Plans**: 1 plan
- [ ] 11-01: Build travel registry database and Refusal upload analysis center.

### Phase 12: Cover Letter & Interview Preparation Generators
**Goal**: Implement automatic cover letter composition and country Q&A simulators.
**Depends on**: Phase 10
**Requirements**: [GEN-01, GEN-02]
**Success Criteria**:
  1. Generates downloadable doc files and lists sample interview questions with answers.
**Plans**: 1 plan
- [ ] 12-01: Build Cover Letter template generator and Interview Q&A console.

### Phase 13: Financial Revenue & Services Dashboard
**Goal**: Build dashboards tracking referral networks, commissions, monthly revenue metrics, and post-landing services.
**Depends on**: Phase 7
**Requirements**: [REV-01, REV-02]
**Success Criteria**:
  1. Visualizes monthly application revenue, approvals rate, and upsell pipelines.
**Plans**: 1 plan
- [ ] 13-01: Build Revenue metrics charts and Referral commissions tables.

### Phase 14: Embassy Calendar & WhatsApp simulator
**Goal**: Calendar tracking for biometric dates and simulated WhatsApp follow-up reminder alerts.
**Depends on**: Phase 9
**Requirements**: [COM-01, COM-02]
**Success Criteria**:
  1. Shows events on a monthly calendar and logs simulated SMS/WhatsApp reminders on timeline.
**Plans**: 1 plan
- [ ] 14-01: Build calendar scheduler component and WhatsApp follow-up simulator dialog.

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Document Center | 3/3 | Complete | 2026-06-03 |
| 2. Intelligent OCR & Verification | 2/2 | Complete | 2026-06-03 |
| 3. AI Validation Engine & Risk Scoring | 2/2 | Complete | 2026-06-03 |
| 4. OCR Canvas Overlays | 1/1 | Complete | 2026-06-03 |
| 5. Action Triggers | 1/1 | Complete | 2026-06-03 |
| 6. Configurator Upload Portal | 1/1 | Complete | 2026-06-03 |
| 7. Operations Telemetry | 1/1 | Complete | 2026-06-03 |
| 8. Audit Trails | 1/1 | Complete | 2026-06-03 |
| 9. Lead CRM & Pipeline Board | 1/1 | Complete | 2026-06-03 |
| 10. AI Eligibility & Country Recommendations | 1/1 | Complete | 2026-06-03 |
| 11. Travel History & AI Refusal Analyst | 0/1 | Pending | — |
| 12. Cover Letter & Prep Generators | 0/1 | Pending | — |
| 13. Revenue & Services Dashboard | 0/1 | Pending | — |
| 14. Embassy Calendar & WhatsApp simulator | 0/1 | Pending | — |
