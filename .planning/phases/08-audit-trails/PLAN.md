# Phase 8 Plan: Audit Trails

This phase integrates system activity logging and renders a chronological stream of events on the Case Details view.

## Scope of Work
- Define the `AuditLog` interface and data methods in `src/lib/db.ts` (already completed during Phase 5 preparation).
- Add logging hooks to case lifecycle triggers in `src/app/cases/[id]/page.tsx`:
  - Case status changes.
  - Checklist item approvals/rejections.
  - OCR document verification.
  - Re-uploads from the applicant portal.
- Expose a chronological event stream in the "Notes & Logs" tab of the Case Details view, styled as a sharp terminal-style timeline.
- Label event sources clearly (e.g., "Priya Kumar", "System AI", "Applicant Portal").

## Verification Tasks
- [ ] View Case details -> select "Notes & Logs" tab.
- [ ] Verify seeded audit logs appear correctly in a chronological list.
- [ ] Change case status -> verify new audit log appears instantly.
- [ ] Approve OCR values -> verify "ocr_approved" event is logged.
- [ ] Send correction request -> verify "correction_requested" event is logged.
