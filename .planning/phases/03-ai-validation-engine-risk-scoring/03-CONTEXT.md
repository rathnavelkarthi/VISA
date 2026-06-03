# Phase 3: AI Validation Engine & Risk Scoring - Context

**Gathered:** 2026-06-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement AI-driven rule validation (passport expiry, statement age, fuzzy name mismatch, large transaction spikes) and aggregate them into a case risk score.

</domain>

<decisions>
## Implementation Decisions

### Name Similarity Fuzzy Checking
- **Algorithm**: Implement a normalized Levenshtein distance string similarity score to compare the applicant name on the Passport with the names on the Bank Statements and Salary Slips. Trigger warnings if similarity drops below 85%.

### Passport Expiry Checks
- **Threshold**: Flag a warning if the Passport Expiry Date is less than 6 months after the expected visa Travel Date.

### Outdated Document Flags
- **Statement Age**: Flag a warning if the Bank Statement closing date is older than 30 days.

### Large Deposit Detection
- **Transaction Anomaly**: Flag a warning if any credit transaction exceeds 200% of the computed average monthly income / balance.

### Aggregate Risk Scoring
- **Risk Levels**: Categorize risk dynamically:
  - **Low**: 0 warning flags.
  - **Medium**: 1-2 minor flags (e.g., statement age).
  - **High**: 3+ minor flags OR a critical name mismatch.
  - **Critical**: Expired passport or invalid identity numbers.

### Claude's Discretion
- Exact UI layout and theme colors of the Risk Score dashboard panel are at Claude's discretion.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/db.ts` holds the case database state.
- `src/lib/ocr-processor.ts` exports document Zod validation schemas.

### Established Patterns
- Component rendering structures and data loaders.

### Integration Points
- Add a new "AI Analysis" panel inside `src/app/cases/[id]/page.tsx` showing the results of validation checks.

</code_context>

<specifics>
## Specific Ideas

- The AI Analysis tab should list each check clearly: Check Name, Status (Pass/Fail), Details, and Action Required.
- Display a large color-coded Risk Badge (Green/Yellow/Red) showing the level and score.

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope.

</deferred>
