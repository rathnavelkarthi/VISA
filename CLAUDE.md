<!-- GSD:project-start source:PROJECT.md -->
## Project

**VisaFlow AI**

VisaFlow AI is an internal visa-processing platform designed for visa consultants, agents, and administrative staff to manage applicants, collect and verify documents, automatically extract key information using OCR and AI, and track the progress of visa applications. The system is entirely internal-facing, supporting roles like Admin, Visa Officer, and Document Reviewer to streamline the operations of EasyStay's visa advisory team.

**Core Value:** Streamline internal visa case processing and eliminate document verification errors through automated country requirements checklists and AI-driven document intelligence.

### Constraints

- **Tech Stack**: Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Supabase, Postgres — Chosen for rapid deployment and robust DB/auth structure.
- **Privacy & Security**: Financial and identity document data must be securely stored and accessible only to authorized roles.
- **OCR Accuracy**: AI and OCR extraction errors must have a verification and manual correction layer.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 15.x | Web Frontend & API Routes | Standard React framework with Server Components and serverless API execution. |
| TypeScript | 5.x | Type Safety | Enforces contract interfaces for OCR schemas and database entities. |
| Supabase | Client v2.x | Backend-as-a-Service | Provides ready-to-use Auth, PostgreSQL database, and Storage for document binary files. |
| PostgreSQL | 16.x | Database Engine | Supports complex relational queries, audit trails, and transactional consistency. |
| Tailwind CSS | 4.x | Styling | Utility-first styling for building responsive, accessible dashboards. |
| shadcn/ui | Latest | UI Component Library | Accessible component primitives (Radix) styled with Tailwind CSS, easy to customize. |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @supabase/supabase-js | 2.x | Database access | Used across all frontend screens and server-side utilities. |
| @tanstack/react-query | 5.x | State & cache management | Manages loading states, caching, and auto-refreshing for visa application list views. |
| zod | 3.x | Runtime validation | Defines schemas for OCR outputs and forms to guarantee data cleanliness before saving. |
| lucide-react | Latest | Icons | Provides clean icons for dashboards and status indicators. |
| pdfjs-dist | 4.x | PDF Rendering | Allows document previewing and inline annotations directly on the web app. |
### Development Tools
| Tool | Purpose | Notes |
|------|---------|-------|
| Supabase CLI | Local DB development and migrations | Essential for testing database constraints and migrations before pushing. |
| TypeScript compiler | Enforcing strict type checks | Configured with `strict: true` to prevent undefined object fields from OCR results. |
## Installation
# Core
# UI
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Next.js 15 | Vite + SPA | If local deployment or a simpler static container architecture is preferred over SSR. |
| Supabase Storage | AWS S3 | If S3 is already standard in the organization's enterprise infrastructure. |
| OpenAI GPT-4o / Claude | Azure OCR Layout | If doing pure MRZ text reading with strict OCR forms without LLM reasoning. |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Client-side PDF OCR | Heavy CPU load, high variance in user browser capabilities. | Supabase Edge Functions + External OCR service. |
| Firebase Storage | Lacks native SQL relational bindings for transaction records. | Supabase Storage + PostgreSQL schemas. |
## Stack Patterns by Variant
- Use a messaging queue (e.g. Supabase DB Webhooks to trigger n8n workflows) rather than inline async Next.js API requests.
- Because it prevents API request timeouts and guarantees delivery retry logic.
## Version Compatibility
| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| Next.js@15.x | React@19.x | Standard framework mapping. |
| @supabase/supabase-js@2.x | PostgreSQL@16 | Fully compatible. |
## Sources
- [Supabase Documentation](https://supabase.com/docs) — Storage and database triggers verified.
- [Next.js Docs](https://nextjs.org/docs) — Router configuration and middleware verification.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
