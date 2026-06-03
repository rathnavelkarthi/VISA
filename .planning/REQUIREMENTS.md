# Requirements: VisaFlow AI

**Defined:** 2026-06-03
**Core Value:** Streamline internal visa case processing and eliminate document verification errors through automated country requirements checklists and AI-driven document intelligence.

## v1 Requirements

### Applicant & Case Management (APPL)

- [ ] **APPL-01**: User can create an applicant profile with name, passport number, date of birth, nationality, phone, email, and address.
- [ ] **APPL-02**: User can search applicants by name, passport number, phone, or email.
- [ ] **APPL-03**: User can create multiple visa cases per applicant (e.g. Case #VC0001).
- [ ] **APPL-04**: User can assign a visa officer and track case status (Documentation Pending, Under Review, Ready for Submission, Submitted, Closed).

### Country Templates & Rules (REQ)

- [ ] **REQ-01**: Admin can create country requirement templates mapping a country and visa type to a required list of document types.
- [ ] **REQ-02**: Checklist Engine automatically generates checklist items for a case based on its country/visa requirements.

### Document Management & Center (DOC)

- [ ] **DOC-01**: User can upload support documents (PDF, JPG, PNG) up to 10MB to Supabase Storage.
- [ ] **DOC-02**: User can preview uploaded documents side-by-side with checklist status/OCR forms.
- [ ] **DOC-03**: User can change the status of document checklist items (Missing, Uploaded, Under Review, Approved, Rejected).

### OCR Extraction & Editing (OCR)

- [ ] **OCR-01**: System automatically runs OCR extraction on Passports (No., Name, DOB, Expiry), Bank Statements (Account Number, Balance), Salary Slips (Employer, Month, Pay), and ITR (Assessment Year, Income).
- [ ] **OCR-02**: User can view the extracted data fields next to the document preview.
- [ ] **OCR-03**: User can correct any transcription/OCR errors in the fields.
- [ ] **OCR-04**: System logs original OCR values, corrected values, corrector ID, and timestamp in an audit corrections table.

### AI Validation Engine (VAL)

- [ ] **VAL-01**: System checks if passport expiry date is within 6 months of the expected travel date.
- [ ] **VAL-02**: System checks if bank statement statement date is older than 30 days.
- [ ] **VAL-03**: System runs fuzzy name matching to compare the name on the passport with the name on the bank statements and salary slips.
- [ ] **VAL-04**: System flags bank deposits that are 200% higher than the average monthly balance.
- [ ] **VAL-05**: System outputs a summary Case Risk Score (Low, Medium, High, Critical) with a summary notes panel.

## v2 Requirements

### Communication & Notes

- **COMM-01**: User can log comments and notes on the case history.
- **COMM-02**: User can send manual WhatsApp/Email messages requesting missing checklist documents.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Original PDF text modification | Illegal/fraudulent to edit financial records; corrections must be stored in DB layer. |
| Customer-facing portal | MVP is internal-only; client notifications are handled by staff. |
| Automatic Embassy Submission | Embassies do not have public APIs; submission must be handled manually by visa officers. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| APPL-01 | Phase 1 | Pending |
| APPL-02 | Phase 1 | Pending |
| APPL-03 | Phase 1 | Pending |
| APPL-04 | Phase 1 | Pending |
| REQ-01 | Phase 1 | Pending |
| REQ-02 | Phase 1 | Pending |
| DOC-01 | Phase 1 | Pending |
| DOC-02 | Phase 1 | Pending |
| DOC-03 | Phase 1 | Pending |
| OCR-01 | Phase 2 | Pending |
| OCR-02 | Phase 2 | Pending |
| OCR-03 | Phase 2 | Pending |
| OCR-04 | Phase 2 | Pending |
| VAL-01 | Phase 3 | Pending |
| VAL-02 | Phase 3 | Pending |
| VAL-03 | Phase 3 | Pending |
| VAL-04 | Phase 3 | Pending |
| VAL-05 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 17 total
- Mapped to phases: 17
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-03*
*Last updated: 2026-06-03 after initial definition*
