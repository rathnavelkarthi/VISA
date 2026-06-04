# Phase 9 Verification Checklist: Lead CRM

This document guides UAT checks for lead pipeline tracking.

## UAT Criteria
- **Kanban Board Presentation**: Verify the Lead CRM page lists 7 columns, and correctly renders seed applicants (John Doe under "New Lead", Jane Smith under "Docs Pending").
- **Drag-and-Drop Operations**: Confirm you can click, drag, and drop lead cards across columns, and that their database `lead_status` updates successfully.
- **Dynamic Case status Sync**:
  1. Drag John Doe to "Interested" -> Verify no case changes (as no case exists).
  2. Drag Jane Smith to "Processing" -> Navigate to cases -> Verify case `#c2` has updated from "Under Review" (if modified) or matches.
  3. Drag Jane Smith to "Documents Pending" -> Verify case `#c2` status updates to "Documentation Pending" in DB.
- **Lead Registering Modal**: Open modal -> Add applicant "Rohit Sharma" -> Verify card is added under "New Lead".
