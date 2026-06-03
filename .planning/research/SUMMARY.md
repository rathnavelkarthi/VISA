# Project Research Summary

**Project:** VisaFlow AI
**Domain:** Visa Case Management System (VCMS)
**Researched:** 2026-06-03
**Confidence:** HIGH

## Executive Summary

VisaFlow AI is an internal platform built to streamline the collection, extraction, and validation of supporting visa documents. By replacing manual checklists with an automated Country Requirements template engine, the system ensures consistent processing standards. Integrations with AI-based document intelligence eliminate manual data entry of passport, bank, and employment details, drastically reducing review time.

To maintain compliance and protect the firm against fraud liability, the architecture separates original uploaded documents from user-inputted corrections. The original document remains read-only in Supabase Storage, while any changes to OCR values are recorded in a separate `ocr_corrections` history log.

Key risks include OCR hallucinations on bank statement columns and name variations on official forms. We mitigate these risks with a side-by-side OCR review UI and automated name similarity scoring algorithms.

## Key Findings

### Recommended Stack

We recommend a modern, serverless Next.js and Supabase stack. 

**Core technologies:**
- **Next.js 15 (React 19)**: Framework for server-rendered views and secure edge function routing.
- **Supabase / PostgreSQL**: RLS policies protect applicant data; database stores cases and audit logs.
- **Supabase Storage**: Secure buckets for document binary files.
- **Claude 3.5 Sonnet / GPT-4o**: Large language models used for structured OCR data parsing.

### Expected Features

**Must have (table stakes):**
- **Applicant & Case CRUD**: Basic database tracking of client information.
- **Country Requirement Engine**: Admin configuration templates for required files.
- **Document upload & side-by-side viewer**: Secure upload and preview of PDF/images.
- **OCR Correction UI**: Staff review of parsed data with change tracking.

**Should have (differentiators):**
- **AI Validation**: Automatic flags for name mismatches, expired passports, or old statements.
- **Financial Trend Analysis**: Detection of high-risk large deposits on bank statements.

**Defer (v2+):**
- Client portal uploads and automated WhatsApp notifications.

### Architecture Approach

A standard App router setup with Next.js executing edge APIs to OCR providers. Database design uses separate tables for `documents`, `ocr_extractions`, and `ocr_corrections` to provide a complete history of data changes.

**Major components:**
1. **Case Details Screen**: Main hub showing the checklist, document viewer, and timeline.
2. **OCR Edge Parser**: Secure Serverless function processing files asynchronously.
3. **Database Audit Logger**: Auto-populated logs capturing any manual value corrections.

### Critical Pitfalls

1. **Altering original statements**: Mitigated by locking uploaded documents and using a review/correction schema.
2. **OCR numerical errors**: Mitigated by schema verification and requiring manual staff approval on extracted figures.
3. **Identity checks misses**: Mitigated by fuzzy name matching.

## Implications for Roadmap

Suggested phase structure:

### Phase 1: Core Case & Document Management
**Rationale:** Build the database schemas and core dashboard first so files can be uploaded and viewed.
**Delivers:** DB tables, Supabase auth/storage, Applicant/Case profiles, and the document checklist UI.
**Addresses:** APPL-MGMT, CASE-MGMT, REQ-ENGINE, DOC-UPLOAD.
**Avoids:** Pitfall 1 (documents are read-only from the start).

### Phase 2: OCR Parsing & Correction Sheet
**Rationale:** Once files can be stored, build the extraction layer to process details automatically.
**Delivers:** OpenAI/Claude parser API routes, OCR extraction fields, and side-by-side edit/correction forms.
**Addresses:** OCR-EXTRACT, OCR-EDIT.
**Avoids:** Pitfall 2 (requires manual approval for all parsed values).

### Phase 3: AI Validation Rules & Risk Engine
**Rationale:** Build smart checks on top of the approved metadata.
**Delivers:** Expiry flags, name similarity checking across files, large deposit flags, and case risk scoring.
**Addresses:** AI-VALIDATE.
**Avoids:** Pitfalls 3 and 4 (name similarity checks and trend flags).

### Research Flags

- **Phase 2:** Multi-page PDF performance. Needs testing for long bank statements to avoid edge function timeouts.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Standard Next.js + Supabase architecture. |
| Features | HIGH | Directly maps to easy-to-use CRUD and APIs. |
| Architecture | HIGH | RLS and database triggers ensure simple auditability. |
| Pitfalls | HIGH | Clear strategies established to prevent financial compliance risks. |

**Overall confidence:** HIGH

---
*Research completed: 2026-06-03*
*Ready for roadmap: yes*
