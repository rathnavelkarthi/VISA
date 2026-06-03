# Pitfalls Research

**Domain:** Visa Case Management System (VCMS)
**Researched:** 2026-06-03
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Document Alteration and Fraud Risks

**What goes wrong:**
Allowing staff to change information in the system such that it generates fake financial or identity documents. This is a severe compliance violation and constitutes fraud.

**Why it happens:**
Staff want to fix minor typo errors on statements or passports to pass strict country rules, but editing the file itself is highly risky.

**How to avoid:**
Never construct features that output modified PDF statements. Build a distinct **Review Layer** that preserves the original document URL and stores corrections separately in an audit log.

**Warning signs:**
Users requesting features like "PDF editor", "modify statement text", or "regenerate statement".

**Phase to address:**
Phase 1 (Database design and document management system architecture).

---

### Pitfall 2: OCR Extraction Hallucinations and Errors

**What goes wrong:**
OCR incorrectly reads a passport number or bank balance (e.g., mistaking `₹1,24,500` for `₹12,450`), leading to automated validation errors or incorrect submissions.

**Why it happens:**
Low quality scans, handwriting, or complex multi-column bank layouts that confuse standard OCR models.

**How to avoid:**
- Use LLMs with high-quality vision models (Claude 3.5 Sonnet or GPT-4o) configured with structured schema outputs.
- Require human review and confirmation of extracted data before marking an item as "Approved".

**Warning signs:**
Mismatch between actual documents and stored metadata.

**Phase to address:**
Phase 2 (OCR Integration).

---

### Pitfall 3: Name Mismatches Across Documents

**What goes wrong:**
An applicant's name varies slightly across files (e.g., "Priya Kumar" on passport, "Priya Kumaran" on bank statement, "Priyadharshini Kumar" on salary slips). Visa officers fail to notice, leading to embassy rejection.

**Why it happens:**
Human checkers skim the name quickly and assume it's fine, but embassy bots or officers reject applications for strict name mismatch.

**How to avoid:**
Implement automated Name Similarity comparison (e.g., using Levenshtein distance or LLM matching) to flag any variations above a threshold.

**Warning signs:**
Rejections under "identity not verified".

**Phase to address:**
Phase 3 (AI Validation Engine).

---

### Pitfall 4: Undetected Large Deposits (Visa Refusal Trigger)

**What goes wrong:**
Applicants deposit a lump sum right before applying to inflate their balance. Embassies flag this as "unexplained funds" and reject the visa.

**Why it happens:**
Standard checklist trackers only verify "closing balance" without checking historical transaction patterns.

**How to avoid:**
Implement transaction trend analysis in the bank statement parser to detect and flag single deposits exceeding 200% of the average historical balance.

**Warning signs:**
Spikes in closing balance with no prior transaction history.

**Phase to address:**
Phase 3 (AI Validation Engine).

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Storing OCR data as a raw JSON blob | Fast schema-less setup | Hard to query specific fields or perform cross-document name checks | Only during initial scaffolding; should be structured in DB tables before launch |
| Skipping file version history | Easier UI upload code | Overwriting original files loses audit trail of corrected items | Never; version control is critical for audit requirements |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Supabase Storage | Public buckets for sensitive files | Restrictive RLS policies and signed URLs with 15-minute expirations |
| OpenAI/Claude API | Direct client-side calls | Next.js API routes with environment variables to secure api keys |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Complex tabular OCR review screens | Staff gets overwhelmed by data grids | Side-by-side view with original PDF preview on the left and form editor on the right |

## "Looks Done But Isn't" Checklist

- [ ] **Document Upload:** Often breaks on large PDF files (>10MB). Validate file size client-side.
- [ ] **Passport Reader:** Fails on expired passports unless dates are explicitly calculated against expected travel dates.
- [ ] **Bank Statement Parser:** Fails on multi-page statements. Verify parser processes all pages.

---
*Pitfalls research for: Visa Case Management*
*Researched: 2026-06-03*
