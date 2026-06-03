# VisaFlow AI

## What This Is

VisaFlow AI is an internal visa-processing platform designed for visa consultants, agents, and administrative staff to manage applicants, collect and verify documents, automatically extract key information using OCR and AI, and track the progress of visa applications. The system is entirely internal-facing, supporting roles like Admin, Visa Officer, and Document Reviewer to streamline the operations of EasyStay's visa advisory team.

## Core Value

Streamline internal visa case processing and eliminate document verification errors through automated country requirements checklists and AI-driven document intelligence.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] **APPL-MGMT**: Create, read, update, and search applicant profiles containing passport, contact, and address details.
- [ ] **CASE-MGMT**: Manage multiple visa cases per applicant with assignable officers, statuses, and checklist completion tracking.
- [ ] **REQ-ENGINE**: Country Requirement Engine allowing admins to define rules and mandatory document sets per country and visa type.
- [ ] **CHECKLIST**: Auto-generate visa document checklists based on country rules and automatically track document statuses.
- [ ] **DOC-MGMT**: Upload, preview, version, and manage support documents (PDF, JPG, PNG) with full audit trail.
- [ ] **OCR-EXTRACT**: Extract structured data from uploaded files (Passports, Bank Statements, Salary Slips, ITR, etc.) using AI OCR.
- [ ] **AI-VALIDATE**: Perform automated checks (expiry, name mismatch, stale statement detection) and output a case risk score.
- [ ] **TIMELINE-NOTES**: Log all case history events in an audit timeline and support internal staff notes.
- [ ] **DASHBOARD**: View aggregate case stats (Total, Active, Pending, Approved), filters, and task lists.
- [ ] **REPORTING**: Generate reports on case counts, approval rates, agent performance, and document completion metrics.

### Out of Scope

- **Client Portal** — Deferred to Phase 2 to focus on internal team workflow efficiency first.
- **WhatsApp Uploads / Email Parsing** — Deferred to Phase 2 to establish core upload UI/UX first.
- **Auto Cover Letter Generator** — Deferred to Phase 2 as a secondary enhancement.
- **Auto Forms & Embassy Tracking** — Deferred to Phase 2; manual forms are sufficient for the MVP.
- **AI Visa Consultant / Chatbot** — Deferred to Phase 3; focus on deterministic checks first.
- **Mobile App / MRZ Scanner App** — Deferred to Phase 3; desktop web is the primary workspace.

## Context

- The target architecture utilizes Next.js 15, Supabase (PostgreSQL, Auth, Storage), and a document intelligence engine (e.g. OpenAI GPT-4o / Claude).
- The system handles sensitive applicant information (personal details, financial statements), requiring robust access controls and clear audit logs.
- EasyStay requires high accuracy in OCR extraction and corrections tracking to prevent visa rejections due to typos or outdated documents.

## Constraints

- **Tech Stack**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Supabase, Postgres — Chosen for rapid deployment and robust DB/auth structure.
- **Privacy & Security**: Financial and identity document data must be securely stored and accessible only to authorized roles.
- **OCR Accuracy**: AI and OCR extraction errors must have a verification and manual correction layer.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Read-only original documents | Audit compliance and fraud prevention; corrections are stored in a separate table | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-03 after initialization*
