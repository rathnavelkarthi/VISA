# VisaFlow AI

## What This Is

VisaFlow AI is an internal visa-processing platform designed for visa consultants, agents, and administrative staff to manage applicants, collect and verify documents, automatically extract key information using OCR and AI, and track the progress of visa applications. The system is entirely internal-facing, supporting roles like Admin, Visa Officer, and Document Reviewer to streamline the operations of EasyStay's visa advisory team.

## Core Value

Streamline internal visa case processing and eliminate document verification errors through automated country requirements checklists and AI-driven document intelligence.

## Requirements

### Validated

- [x] **APPL-MGMT**: Create, read, update, and search applicant profiles containing passport, contact, and address details. (Validated in Milestone v2.0)
- [x] **CASE-MGMT**: Manage multiple visa cases per applicant with assignable officers, statuses, and checklist completion tracking. (Validated in Milestone v2.0)
- [x] **REQ-ENGINE**: Country Requirement Engine allowing admins to define rules and mandatory document sets per country and visa type. (Validated in Milestone v2.0)
- [x] **CHECKLIST**: Auto-generate visa document checklists based on country rules and automatically track document statuses. (Validated in Milestone v2.0)
- [x] **DOC-MGMT**: Upload, preview, version, and manage support documents (PDF, JPG, PNG) with full audit trail. (Validated in Milestone v2.0)
- [x] **OCR-EXTRACT**: Extract structured data from uploaded files (Passports, Bank Statements, Salary Slips, ITR, etc.) using AI OCR. (Validated in Milestone v2.0)
- [x] **AI-VALIDATE**: Perform automated checks (expiry, name mismatch, stale statement detection) and output a case risk score. (Validated in Milestone v2.0)
- [x] **TIMELINE-NOTES**: Log all case history events in an audit timeline and support internal staff notes. (Validated in Milestone v2.0)
- [x] **DASHBOARD**: View aggregate case stats (Total, Active, Pending, Approved), filters, and task lists. (Validated in Milestone v2.0)
- [x] **REPORTING**: Generate reports on case counts, approval rates, agent performance, and document completion metrics. (Validated in Milestone v2.0)

### Active

- [x] **CRM-PIPELINE**: Kanban Board Lead CRM showing Lead statuses (New Lead, Contacted, Interested, Documents Pending, Processing, Approved, Rejected). (Validated in Milestone v3.0)
- [x] **ELIGIBILITY-AI**: Profile-based Eligibility Checker scoring applicant profiles and detailing strengths, weaknesses, and optimization rules. (Validated in Milestone v3.0)
- [x] **REC-ENGINE**: Dynamic Country Recommendation scoring country ease-of-visa match. (Validated in Milestone v3.0)
- [ ] **TRAVEL-HISTORY**: Travel History database track and previous visa builder.
- [ ] **REJECTION-AI**: AI Rejection letter parsing and resolution rule suggestion interface.
- [ ] **GENERATORS-AI**: Auto-generate cover letters (Tourist, Business, Invitation) and embassy Q&A interview prep sheets.
- [ ] **DASHBOARD-REV**: Financial Revenue Dashboard tracking monthly cases, revenue stats, approvals, and post-landing upsells.
- [ ] **WHATSAPP-REM**: Automated WhatsApp reminders simulator for missing documents checklist.
- [ ] **APPT-TRACK**: VFS/embassy biometrics and interview calendar date tracking.

### Out of Scope

- **AI Visa Consultant / Chatbot** — Focus on deterministic checklist validation and scoring instead of chat-based agents.
- **Mobile App / MRZ Scanner App** — Desktop web remains the primary workspace for consultants.
- **University Student SOP Writing** — SOP templates are supported, but full custom SOP creation is out of scope.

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
