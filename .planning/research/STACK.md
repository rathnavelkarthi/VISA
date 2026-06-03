# Stack Research

**Domain:** Visa Case Management System (VCMS)
**Researched:** 2026-06-03
**Confidence:** HIGH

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

```bash
# Core
npm install @supabase/supabase-js @tanstack/react-query zod lucide-react pdfjs-dist

# UI
npx -y shadcn@latest init
npx -y shadcn@latest add card table dialog input button select tabs toast label
```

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

**If document processing scale exceeds 10k documents/month:**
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

---
*Stack research for: Visa Case Management*
*Researched: 2026-06-03*
