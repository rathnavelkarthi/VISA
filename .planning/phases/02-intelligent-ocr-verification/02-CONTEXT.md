# Phase 2: Intelligent OCR & Verification - Context

**Gathered:** 2026-06-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Integrate LLM-based OCR extraction for Identity (Passport) and Financials (Bank Statements, Salary Slips, ITR), and create a side-by-side review UI with audit corrections history logs.

</domain>

<decisions>
## Implementation Decisions

### OCR Engine API Route Integration
- **OCR Method**: Implement a Next.js Serverless API route (`/api/ocr/extract`) that loads the uploaded document and passes it to an LLM (OpenAI GPT-4o / Claude) using structured output matching Zod validation schemas.

### Confidence Score Extraction
- **Confidence Scoring**: Require the LLM schema to return a calculated confidence score (0-100) per field based on OCR legibility and alignment.

### Audit Logging & Corrections
- **Immutable Original Data**: Store the original extracted values in `ocr_extractions`. Write any subsequent corrections to a dedicated `ocr_corrections` history table, capturing who made the correction and when.

### Role Authorization
- **Review Interface Permission**: Permit editing of extracted values and final document approval ONLY to users with roles `document_reviewer` or `admin`. Keep it read-only for standard `visa_officer` roles.

### Claude's Discretion
- Visual design elements of the OCR review form, exact JSON schema field names returned by the LLM, and prompt engineering instructions are at Claude's discretion.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/db.ts` contains the local database service layer with functions like `getExtractions`, `addExtraction`, `updateExtractionValue`, and `addCorrection`.
- `src/components/document-viewer.tsx` contains the layout structure for the OCR panel displaying field inputs.

### Established Patterns
- RLS policy checks and local storage fallback bindings.

### Integration Points
- `/api/ocr/extract` Next.js API endpoint.
- Side-by-side view inside `src/app/cases/[id]/page.tsx` triggering OCR on mock uploads.

</code_context>

<specifics>
## Specific Ideas

- The OCR Panel should display confidence percentages clearly using colors (e.g. green for high confidence > 90%, yellow for low confidence).
- Document reviewer should be able to edit values and hit "Approve & Save OCR" to lock the verification status.

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope.

</deferred>
