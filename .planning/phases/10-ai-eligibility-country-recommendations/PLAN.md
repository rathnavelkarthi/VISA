# Phase 10 Plan: AI Eligibility & Country Recommendations

This phase implements applicant profiling forms, eligibility score analysis, and country matching recommendation metrics.

## Scope of Work
- **Database Upgrades**:
  - Add profile metrics to `Applicant` interface in `src/lib/db.ts`: `age`, `marital_status`, `occupation`, `monthly_income`, `travel_history_count`.
  - Implement `updateApplicantEligibility` in `VCMSDB`.
- **Scoring Engine**:
  - Create scoring rules in `src/lib/validators.ts`:
    - Base factors (income, occupation stability, travel history, age brackets, marital status).
    - Ranked country ease index calculation (UAE, Singapore, Thailand, Australia, Japan).
    - Dynamic strengths, weaknesses, and recommendation suggestions.
- **UI Eligibility Drawer/Modal in Lead CRM**:
  - Clicking "Verify Eligibility" on any CRM card opens the eligibility checker modal.
  - Form to update profiling fields.
  - Side-by-side display of the analysis output:
    - **Approval Probability** (e.g. "82%")
    - **Strengths list** (e.g. "Stable occupation", "Healthy bank balance")
    - **Weaknesses list** (e.g. "No travel history")
    - **Resolution Recommendation** (e.g. "Add a Singapore trip before applying")
    - **Best Country Options List**: Ranked list showing country match scores. Clicking a country updates the detailed checklist and lets you immediately target it for case creation.

## Verification Tasks
- [ ] Open the **Lead CRM** Kanban board.
- [ ] Click "Add Eligibility" or "Verify Eligibility" on John Doe's card.
- [ ] Enter a profile: Age 28, Income ₹75,000, Occupation "Salaried", Travel History "None".
- [ ] Click "Calculate Score". Verify the approval probability, strengths, weaknesses, and recommendations appear.
- [ ] Verify the ranked country recommendation engine lists UAE/Singapore first, and clicking one shows details.
