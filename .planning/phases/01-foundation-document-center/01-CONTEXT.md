# Phase 1: Foundation & Document Center - Context

**Gathered:** 2026-06-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Set up the Supabase database schema, RLS policies, applicant/case CRUD, and secure document upload/preview. This phase establishes the foundation for managing applicant records, visa cases, requirements checklists, and file attachments.

</domain>

<decisions>
## Implementation Decisions

### Database Schema & Supabase Configuration
- **Migration Strategy**: Use local Supabase CLI for migration scripting to keep schema changes version-controlled and reproducible.
- **Document Access**: Serve files via Supabase secure signed URLs (15-minute expiration) to maintain privacy compliance.

### User Roles & Access Control
- **Authentication**: Use Supabase Auth with metadata claims (e.g., `role: "visa_officer"`) enforced via custom Postgres RLS policies and Next.js middleware.

### Checklist Initialization
- **Auto-generation**: Implement a Postgres database trigger on the `visa_cases` table to automatically query `checklist_templates` and populate `checklist_items` when a case is created.

### UI Layout & Viewing
- **Preview Panel**: Renders a side-by-side layout (60% width document viewer on the left, 40% width case checklist/details form on the right).

### Claude's Discretion
- General page navigation design and visual design details (e.g., specific colors from the modern dark palette, transitions) are at Claude's discretion.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- None (greenfield project).

### Established Patterns
- Greenfield setup using Next.js 15, React 19, TypeScript, Tailwind CSS, and shadcn/ui.

### Integration Points
- Setup main app routes under `/src/app/` (dashboard, applicants, cases, templates, settings).

</code_context>

<specifics>
## Specific Ideas

- The dashboard should present widgets tracking active cases, approved/rejected cases, pending documents, and today's tasks.
- Checklist template configurations should be easily manageable via an admin view.

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope.

</deferred>
