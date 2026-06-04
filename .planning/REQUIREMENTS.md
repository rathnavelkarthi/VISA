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

### OCR Canvas Overlays (VAL-OVERLAY)
- [ ] **OCR-05**: User can view interactive bounding boxes overlaid on mock document images.
- [ ] **OCR-06**: Clicking an OCR input field highlights and focuses the corresponding document overlay box, and vice versa.

### AI Action Triggers (VAL-TRIGGER)
- [ ] **VAL-06**: System displays a "Request Correction" action for flagged documents with low similarity or stale dates.
- [ ] **VAL-07**: User can compile and send an automated, professional email/SMS request to the applicant to correct document errors.

### Configurator Upload Portal (PORTAL)
- [ ] **PORT-01**: Applicant can access a secure, upload-only portal for their case.
- [ ] **PORT-02**: Applicant can upload documents and view real-time mock processing progress indicators (scanning, verifying, success/flagged).

### Operations Telemetry (TEL)
- [ ] **TEL-01**: System provides an Operations Telemetry dashboard with bar charts representing review times and rejection rates.
- [ ] **TEL-02**: System tracks and displays active officer workloads and case throughput statistics.

### Audit Trails (AUD)
- [ ] **AUD-01**: System logs all core actions (upload, OCR correction, state changes, messages) as chronologically-ordered events.
- [ ] **AUD-02**: User can view a scrollable terminal-style timeline audit log inside the case details screen.

## v3 Requirements

### Lead CRM & Kanban Pipeline (CRM)
- [ ] **CRM-01**: User can view a Kanban board showing leads categorized in pipeline columns (New Lead, Contacted, Interested, Documents Pending, Processing, Approved, Rejected).
- [ ] **CRM-02**: User can drag-and-drop leads to change status, updating database states and triggering appropriate follow-ups.

### AI Qualification & Recommendations (EVAL)
- [ ] **EVAL-01**: User can input applicant profile (Age, Nationality, Marital Status, Occupation, Monthly Income, Travel History) to run the AI Eligibility Checker.
- [ ] **EVAL-02**: Checker outputs a quantitative approval percentage probability, list of strengths, list of weaknesses, and a concrete recommendation (e.g. "Add a Singapore trip before applying").
- [ ] **EVAL-03**: User can run the Country Recommendation Engine to obtain a ranked list of easiest matching visa destinations for a given profile.

### Travel History & Rejection Analyst (REJECT)
- [ ] **REJ-01**: User can log past travel records (visas, entry/exit dates, rejections) to build a verified travel history.
- [ ] **REJ-02**: User can upload a visa refusal/rejection letter. AI parses the rejection grounds (e.g. "Insufficient proof of return") and outputs specific corrective recommendations.

### AI Generators (GEN)
- [ ] **GEN-01**: System automatically generates specialized Cover Letters (Tourist, Business, or Invitation explanation letter) pre-populated with applicant details, travel itinerary, and embassy format constraints.
- [ ] **GEN-02**: System automatically compiles country-specific Interview Preparation Q&A sheets for applicant training (e.g. "Why are you visiting?", "Who pays?").

### Revenue Dashboard & Post-Landing (REV)
- [ ] **REV-01**: Dashboard tracks financial metrics (applications count, total monthly revenue, approvals counts, overall success rate, and commission records).
- [ ] **REV-02**: System displays post-landing service upsell tracking (SIM Card activation, accommodation bookings, local bank setup support).

### Embassy Calendar & WhatsApp Reminders (COMMS)
- [ ] **COM-01**: Tracks VFS appointments, biometrics, and interview dates in a calendar UI layout.
- [ ] **COM-02**: Simulates automated WhatsApp reminder alerts for missing checklist documents, with custom template text and upload links.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Original PDF text modification | Illegal/fraudulent to edit financial records; corrections must be stored in DB layer. |
| Automatic Embassy Submission | Embassies do not have public APIs; submission must be handled manually by visa officers. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| APPL-01 | Phase 1 | Completed |
| APPL-02 | Phase 1 | Completed |
| APPL-03 | Phase 1 | Completed |
| APPL-04 | Phase 1 | Completed |
| REQ-01 | Phase 1 | Completed |
| REQ-02 | Phase 1 | Completed |
| DOC-01 | Phase 1 | Completed |
| DOC-02 | Phase 1 | Completed |
| DOC-03 | Phase 1 | Completed |
| OCR-01 | Phase 2 | Completed |
| OCR-02 | Phase 2 | Completed |
| OCR-03 | Phase 2 | Completed |
| OCR-04 | Phase 2 | Completed |
| VAL-01 | Phase 3 | Completed |
| VAL-02 | Phase 3 | Completed |
| VAL-03 | Phase 3 | Completed |
| VAL-04 | Phase 3 | Completed |
| VAL-05 | Phase 3 | Completed |
| OCR-05 | Phase 4 | Completed |
| OCR-06 | Phase 4 | Completed |
| VAL-06 | Phase 5 | Completed |
| VAL-07 | Phase 5 | Completed |
| PORT-01 | Phase 6 | Completed |
| PORT-02 | Phase 6 | Completed |
| TEL-01 | Phase 7 | Completed |
| TEL-02 | Phase 7 | Completed |
| AUD-01 | Phase 8 | Completed |
| AUD-02 | Phase 8 | Completed |
| CRM-01 | Phase 9 | Pending |
| CRM-02 | Phase 9 | Pending |
| EVAL-01 | Phase 10 | Pending |
| EVAL-02 | Phase 10 | Pending |
| EVAL-03 | Phase 10 | Pending |
| REJ-01 | Phase 11 | Pending |
| REJ-02 | Phase 11 | Pending |
| GEN-01 | Phase 12 | Pending |
| GEN-02 | Phase 12 | Pending |
| REV-01 | Phase 13 | Pending |
| REV-02 | Phase 13 | Pending |
| COM-01 | Phase 14 | Pending |
| COM-02 | Phase 14 | Pending |

**Coverage:**
- v1 requirements: 18 total (18 completed)
- v2 requirements: 10 total (10 completed)
- v3 requirements: 13 total (13 pending)
- Total mapped to phases: 41
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-03*
*Last updated: 2026-06-03 after Milestone v3.0 definitions*
