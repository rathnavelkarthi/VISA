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

## Phase Details

### Phase 1: Foundation & Document Center
**Goal**: Set up the Supabase database schema, RLS policies, applicant/case CRUD, and secure document upload/preview.
**Depends on**: Nothing (first phase)
**Requirements**: [APPL-01, APPL-02, APPL-03, APPL-04, REQ-01, REQ-02, DOC-01, DOC-02, DOC-03]
**Success Criteria** (what must be TRUE):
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
**Success Criteria** (what must be TRUE):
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
**Success Criteria** (what must be TRUE):
  1. System automatically flags expired passports, old bank statements, and mismatched names.
  2. System flags suspicious transaction trends (large deposits > 200% average balance).
  3. Visa Officer can view a unified Case Risk Score (Low, Medium, High, Critical) with a summary notes panel.
**Plans**: 2 plans

Plans:
- [ ] 03-01: Compliance rules check API and fuzzy name matching scoring algorithm.
- [ ] 03-02: Unified Risk Dashboard and Case Notes feedback panel.

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Document Center | 0/3 | Complete    | 2026-06-03 |
| 2. Intelligent OCR & Verification | 0/2 | Complete    | 2026-06-03 |
| 3. AI Validation Engine & Risk Scoring | 0/2 | Complete    | 2026-06-03 |
