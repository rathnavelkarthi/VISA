# Architecture Research

**Domain:** Visa Case Management System (VCMS)
**Researched:** 2026-06-03
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Next.js Frontend (React 19)          │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐        │
│  │ Dashboard│  │ Cases   │  │ OCR UI  │  │ Check   │        │
│  │ Screen  │  │ Profile │  │ Sheet   │  │ list    │        │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘        │
│       │            │            │            │              │
├───────┴────────────┴────────────┴────────────┴──────────────┤
│                        Next.js Server API Routes            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │     OCR Extraction Service (OpenAI / Claude API)    │    │
│  └─────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│                        Supabase Backend                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                   │
│  │ Postgres │  │ Supabase │  │ Supabase │                   │
│  │ Database │  │ Storage  │  │ Auth     │                   │
│  └──────────┘  └──────────┘  └──────────┘                   │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Next.js App Router | Routing, layout shells, user pages | React Server Components fetching data from Supabase. |
| Supabase Storage | Storing uploaded applicant PDFs/images | Secure buckets with folder structure: `/cases/[case_id]/[doc_id]`. |
| OCR Edge API | Processing uploaded documents for text extraction | Edge Function calling LLM parser with zod-based JSON response. |
| Checklist Component | Displays dynamic checklist items based on country | Client component syncing DB state with checkboxes. |
| OCR Data Editor | Form displaying extracted fields vs original values | Editable fields logging changes into the `ocr_corrections` table. |

## Recommended Project Structure

```
src/
├── app/
│   ├── dashboard/             # Dashboard screen & stats
│   ├── applicants/            # Applicant list and profile sheets
│   ├── cases/
│   │   ├── [id]/              # Case details view
│   │   │   ├── checklist/     # Checklist tab
│   │   │   ├── documents/     # Documents & OCR tabs
│   │   │   └── page.tsx
│   ├── templates/             # Country Requirements templates
│   ├── layout.tsx
│   └── page.tsx               # Login page redirects
├── components/
│   ├── ui/                    # shadcn primitives
│   ├── document-viewer.tsx    # Inline PDF/image preview component
│   ├── ocr-editor.tsx         # OCR Corrections form
│   └── case-timeline.tsx      # Chronological audit timeline
├── lib/
│   ├── supabase.ts            # Client client & hooks
│   ├── ocr-processor.ts       # Extractor utilities calling LLM
│   └── validators.ts          # Expiry / date mismatch checks
supabase/
├── migrations/                # Supabase schema definitions
└── config.toml
```

### Structure Rationale

- **src/app/**: Keeps server routes and views organized using Next.js App Router conventions.
- **src/components/**: Separates generic UI components (shadcn/ui) from complex feature components like the inline PDF viewer and OCR form.
- **src/lib/**: Groups core business logic (calling the LLM, running database validation checks) away from UI components.

## Architectural Patterns

### Pattern 1: OCR Verification Layer (Immutable File upload)

**What:** Storing the raw file and extracted AI fields in separate database tables. Any edits by staff write to a child `ocr_corrections` table instead of altering the raw file or direct fields.
**When to use:** Crucial for financial and personal details auditability.
**Trade-offs:** Requires an extra join query to show corrected values, but preserves data lineage.

**Example:**
```typescript
interface OCRCorrection {
  id: string;
  document_id: string;
  field_name: string;
  original_value: string;
  corrected_value: string;
  corrected_by: string;
  corrected_at: string;
}
```

### Pattern 2: Schema validation via Zod

**What:** Validating OCR outputs using Zod schemas to ensure all essential fields are parsed and correct.
**When to use:** Run immediately after parsing a document.
**Trade-offs:** Can fail if OCR output deviates; needs a fallback to save whatever it parsed with low confidence.

## Data Flow

### Request Flow

```
[Upload Document]
     ↓
[Supabase Storage] → [Trigger OCR API Route] → [Call OpenAI/Claude]
     ↓                        ↓                        ↓
[Save Doc url]   ←     [Parse fields]    ←     [Return structured JSON]
     ↓
[Checklist auto-updates status to "Under Review"]
     ↓
[Reviewer corrects OCR typos in UI] → [Write to corrections log] → [Status to "Approved"]
```

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k users | Single Supabase instance with Next.js hosted on Vercel is extremely cost-effective and low maintenance. |
| 1k-10k users | Cache requirement templates in memory or Redis to prevent repeated DB joins; use Postgres indexing. |

### Scaling Priorities

1. **OCR Request Timeouts**: LLM calls can take 5-10 seconds. Run OCR asynchronously; notify the frontend via real-time Postgres channels when complete rather than blocking the upload thread.

## Anti-Patterns

### Anti-Pattern 1: Altering Original Document Data
**What people do:** Editing the main document data directly in the database without tracking the correction.
**Why it's wrong:** Loss of trace history. You cannot verify if the OCR failed or if the user modified it maliciously.
**Do this instead:** Store original values and log all corrections in `ocr_corrections`.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| OpenAI API | REST Client (sdk) | Structured output (JSON mode) to extract text. |
| Supabase Storage | Webhooks / SDK | Serves assets securely via signed URLs. |

---
*Architecture research for: Visa Case Management*
*Researched: 2026-06-03*
