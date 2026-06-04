# Phase 12 Plan: Cover Letter & Interview Preparation Generators

Add LLM-backed cover letter composition and country-specific interview Q&A simulators to each case. Both generators reuse the `/api/extract` Edge LLM pattern, persist artifacts on the in-memory `Case` record, and expose dedicated case sub-routes styled with BMW M-Design tokens (dark canvas, uppercase labels, `rounded-none`, M-tricolor accents).

## Scope of Work

- **Database Schema Upgrades** (`src/lib/db.ts`, `src/lib/validators.ts`):
  - Add `CoverLetter { id: string; case_id: string; type: 'tourist'|'business'|'invitation'; body_md: string; generated_at: string }`.
  - Add `InterviewPrep { id: string; case_id: string; country: string; questions: { q: string; suggested_answer: string }[]; generated_at: string }`.
  - Extend `Case` with `cover_letters: CoverLetter[]` and `interview_preps: InterviewPrep[]` (default `[]`).
  - Add `VCMSDB.addCoverLetter(caseId, letter)`, `listCoverLetters(caseId)`, `addInterviewPrep(caseId, prep)`, `latestInterviewPrep(caseId, country)`.
  - Add zod validators `coverLetterSchema`, `interviewPrepSchema`.

- **Cover Letter Generator** (`src/app/cases/[id]/cover-letter/page.tsx`, `src/app/api/cover-letter/route.ts`):
  - Page: type selector (Tourist / Business / Invitation) as M-tricolor segmented control, "GENERATE" button, two-column editable markdown preview (left raw textarea, right rendered), action row with "DOWNLOAD .DOCX" (client-side via `docx` lib) and "COPY".
  - API: `POST /api/cover-letter` body `{ case_id, type }`. Loads applicant + case + country, builds system prompt enforcing embassy format constraints (≤400 words, formal salutation, itinerary block, financial assurance), calls Edge LLM, returns `{ id, body_md, generated_at }` and persists via `VCMSDB.addCoverLetter`.

- **Interview Prep Console** (`src/app/cases/[id]/interview-prep/page.tsx`, `src/app/api/interview-prep/route.ts`):
  - Page: flashcard list (one Q&A per card, `rounded-none` black card + tricolor left border), header controls "REGENERATE" and "PRACTICE MODE" toggle (hides `suggested_answer` until card tapped).
  - API: `POST /api/interview-prep` body `{ case_id, country, visa_type }`. Prompts LLM for 10 country-specific consular questions with suggested answers grounded in applicant profile; persists via `VCMSDB.addInterviewPrep`.

- **Case Detail Wiring** (`src/app/cases/[id]/page.tsx`): add two M-styled nav tiles "COVER LETTER" and "INTERVIEW PREP" linking to the new sub-routes; show latest `generated_at` timestamp per tile.

- **UI Styling**: All new surfaces inherit globals from `src/app/globals.css` — `bg-black text-white`, `uppercase tracking-widest`, `rounded-none`, borders in `#1c69d4` / `#000` / `#d40000` tricolor; buttons use existing `.m-btn` class.

## Verification Tasks

- [ ] `npm run build` succeeds with new routes registered.
- [ ] `POST /api/cover-letter` returns markdown letter for each of the 3 types and persists to `Case.cover_letters`.
- [ ] `/cases/[id]/cover-letter` renders generated markdown, allows in-place edit, and "COPY" writes to clipboard.
- [ ] "DOWNLOAD .DOCX" produces a valid `.docx` file containing the edited body.
- [ ] `POST /api/interview-prep` returns ≥8 Q&A pairs tailored to `country` + `visa_type`.
- [ ] `/cases/[id]/interview-prep` renders flashcards; "PRACTICE MODE" hides answers until card click; "REGENERATE" replaces list.
- [ ] Case detail page exposes both nav tiles and reflects latest `generated_at`.
- [ ] All new surfaces pass BMW M-Design lint: no rounded corners, uppercase labels, tricolor accents present.
