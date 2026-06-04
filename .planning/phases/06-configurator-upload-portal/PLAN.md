# Phase 6 Plan: Configurator Upload Portal

This phase creates a simplified, applicant-facing upload portal at `/portal/[caseId]`.

## Scope of Work
- Build a new Next.js client-side route `/portal/[caseId]`.
- Design page using M-design aesthetics: near-black canvas `#000000`, zero border-radius, clean sans-serif/display typography, M-signature tricolor stripe, and full-bleed banner `/images/bmw_m_racetrack.png`.
- Fetch case and applicant details to display dynamic checklist.
- Support drag-and-drop / select-file uploading.
- Implement real-time uploading states and pipeline animations:
  - "Uploading to secure storage..."
  - "Scanning Document [OCR Process]..."
  - "Verifying details..."
  - "Verified" (state completes and writes to localStorage).
- Handle re-upload of previously rejected documents.

## Verification Tasks
- [ ] Open `/portal/c2` in browser.
- [ ] View case summary and checklist of documents (shows approved, uploaded, rejected, and missing items).
- [ ] Upload file for a missing document.
- [ ] Watch real-time pipeline status cycle through scanning and verification animations.
- [ ] Verify checklist status updates to "Under Review" upon completion.
