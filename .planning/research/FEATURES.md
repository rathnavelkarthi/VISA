# Feature Research

**Domain:** Visa Case Management System (VCMS)
**Researched:** 2026-06-03
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Applicant Management | Storing passport and contact info. | LOW | Relational database mapping with basic CRUD. |
| Visa Case Management | Multiple visa applications per applicant. | LOW | Tracks statuses: documentation pending, under review, ready. |
| Country Requirement Engine | Rules engine for required documents. | MEDIUM | Standardizes document lists (e.g. Passport, Bank Statement). |
| Document Management Center | Storing, uploading, previewing docs. | MEDIUM | Connects to Supabase Storage with local browser PDF view. |
| Checklist Engine | Visual checklists dynamically loaded. | MEDIUM | Updates checklist items as files are uploaded. |
| OCR Correction Screen | Staff review and edit extracted fields. | HIGH | Renders extracted OCR data with form inputs to edit. |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| AI OCR Data Extraction | Auto-populates passport details and bank balances. | HIGH | Uses Google Document AI/OpenAI to extract specific fields. |
| AI Validation Engine | Detects stale bank statements and name mismatches. | HIGH | Compares OCR name with passport name; flags expiry. |
| Timeline & Audit Log | Logs who changed what OCR values and when. | MEDIUM | Auditable history to prevent and trace staff errors. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Original PDF Editing | "Correcting" bank statement text on the original file. | Legally problematic. Creating or altering financial files is fraudulent. | Maintain an immutable original file upload and store staff corrections in an `ocr_corrections` table. |
| Real-time messaging with applicants | Keeping applicants updated immediately. | Scope creep for MVP; shifts focus away from internal agent efficiency. | Simple email/WhatsApp templates manually sent or automated via n8n. |

## Feature Dependencies

```
[Country Requirement Engine] ──loads template──> [Checklist Engine]
                                                       ▲
                                                   auto-updates
                                                       │
[Document Management Center] ──triggers OCR ────> [AI OCR Extraction]
                                                       │
                                                    populates
                                                       │
                                                 [OCR Correction Screen]
                                                       │
                                                    triggers
                                                       ▼
                                            [AI Validation Engine]
```

### Dependency Notes

- **Country Requirement Engine loads Checklist Engine**: Case checklist cannot exist without first matching a country and visa type configuration template.
- **Document Management Center triggers AI OCR**: Data extraction relies on a successful file upload to Supabase Storage first.
- **AI OCR triggers OCR Correction Screen**: Staff can only review and correct fields that have been parsed and saved to the database.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] **APPL-MGMT** — Manage applicant profiles (name, nationality, DOB, passport).
- [ ] **CASE-MGMT** — Track case status and assign case officer.
- [ ] **REQ-ENGINE** — Create required document template lists for selected countries.
- [ ] **CHECKLIST-MGMT** — Load checklists and mark documents as uploaded, under review, or approved.
- [ ] **DOC-UPLOAD** — Upload PDF/image support documents.
- [ ] **OCR-EXTRACT** — Extract passport details, salary slips, ITR, and bank balances.
- [ ] **OCR-EDIT** — Edit extracted data in a correction UI and save version logs.
- [ ] **AI-VALIDATE** — Flag expired passports, name mismatches, and bank statements older than 30 days.

### Add After Validation (v1.x)

- [ ] **Timeline** — Audit log display for all updates.
- [ ] **Dashboard Widgets** — Analytics on processing times.
- [ ] **Automatic Cover Letter Generator** — Synthesize profile + itinerary into a PDF draft.

### Future Consideration (v2+)

- [ ] **Client Portal** — External portals for clients to upload documents directly.
- [ ] **WhatsApp/Email Integration** — Auto-notifying clients about missing files.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Applicant Management | HIGH | LOW | P1 |
| Visa Case Management | HIGH | LOW | P1 |
| Requirement Templates | HIGH | MEDIUM | P1 |
| Document Upload & Preview | HIGH | MEDIUM | P1 |
| OCR Data Extraction | HIGH | HIGH | P1 |
| OCR Correction Screen | HIGH | MEDIUM | P1 |
| AI Validation Checks | HIGH | HIGH | P1 |
| Case Timeline & Audit Log | MEDIUM | MEDIUM | P2 |
| Dashboard & Reporting | MEDIUM | MEDIUM | P2 |

## Competitor Feature Analysis

| Feature | Generic Case Tracker | Custom Agent System | Our Approach |
|---------|----------------------|---------------------|--------------|
| OCR Parsing | None. Manual typing. | Basic template zones. | LLM-based intelligent extraction of key financial/identity data. |
| Audit Trail | Simple edit history. | None. | DB-enforced immutable original + logged correction layer. |

## Sources

- Operations team requirements for EasyStay.
- Feedback regarding frequent document verification rejections.

---
*Feature research for: Visa Case Management*
*Researched: 2026-06-03*
