# Phase 9 Plan: Lead CRM & Pipeline Board

This phase implements a Kanban-style CRM board for tracking leads through stages (New Lead, Contacted, Interested, Documents Pending, Processing, Approved, Rejected) and syncing these CRM states with actual visa cases.

## Scope of Work
- **Database Schema Upgrades**:
  - Add `lead_status` to `Applicant` interface in `src/lib/db.ts`.
  - Default `lead_status` to `'New Lead'` for all new applicants.
  - Implement a `updateApplicantLeadStatus` helper in `VCMSDB`.
- **CRM Kanban Board Component**:
  - Create a new route `/crm` with sidebar integration.
  - Render columns for each CRM stage:
    1. New Lead
    2. Contacted
    3. Interested
    4. Documents Pending
    5. Processing
    6. Approved
    7. Rejected
  - Display cards in each column representing applicants. Card details show applicant name, email, phone, and active cases count.
  - Add drag-and-drop capability (HTML5 Drag and Drop API) to move cards between columns.
  - Automatically synchronize case status when moving cards (e.g. moving to "Documents Pending" syncs corresponding cases to "Documentation Pending"; moving to "Approved" syncs case to "Approved").
- **UI Styling**:
  - Follow the BMW M-Design constraints: dark canvas, uppercase headers, zero-radius borders (`rounded-none`), and subtle M-tricolor stripe details.

## Verification Tasks
- [ ] Open the Sidebar and click the new **Lead CRM** link.
- [ ] Verify the Kanban board renders 7 columns with correct applicant cards.
- [ ] Drag an applicant card from "New Lead" to "Contacted" and verify the status is updated.
- [ ] Drag a lead card to "Documents Pending" and verify that any active visa cases for that applicant are automatically updated to "Documentation Pending".
