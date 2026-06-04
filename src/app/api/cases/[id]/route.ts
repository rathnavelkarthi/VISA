import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';
import { getSupabaseAdmin } from '@/lib/supabase-server';

export const runtime = 'nodejs';

// Resolves a route parameter (which can be a UUID or a URL-friendly name slug) to the correct case ID
async function resolveCaseId(paramId: string): Promise<string | null> {
  const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (UUID_RX.test(paramId)) {
    return paramId;
  }

  // Name slug resolution helper
  const applicants = await VCMSDB.getApplicants();
  const getSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const matchingApplicant = applicants.find(a => getSlug(a.name) === paramId.toLowerCase().trim());
  if (!matchingApplicant) return null;

  const cases = await VCMSDB.getCases();
  const applicantCases = cases.filter(c => c.applicant_id === matchingApplicant.id);
  if (applicantCases.length === 0) return null;

  // Return the latest active case ID
  return applicantCases[0].id;
}

// GET: Fetch case details and all related data in one payload
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cleanId = await resolveCaseId(id);
    if (!cleanId) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const [visaCase, applicants, checklist, documents, notes, auditLogs] = await Promise.all([
      VCMSDB.getCaseById(cleanId),
      VCMSDB.getApplicants(),
      VCMSDB.getChecklistItems(cleanId),
      VCMSDB.getDocuments(cleanId),
      VCMSDB.getNotes(cleanId),
      VCMSDB.getAuditLogs(cleanId),
    ]);

    if (!visaCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const applicant = applicants.find((a) => a.id === visaCase.applicant_id) || null;

    let finalChecklist = checklist;
    if (finalChecklist.length === 0) {
      const checklistDetails = VCMSDB.getChecklistDetails(visaCase.country, visaCase.visa_type);
      if (checklistDetails.length) {
        const rows = checklistDetails.map((detail) => ({
          case_id: cleanId,
          document_name: detail.document_name,
          status: 'Missing' as const,
          country: visaCase.country,
          visa_type: visaCase.visa_type,
          mandatory: detail.mandatory,
          conditional_requirement: detail.conditional_requirement,
          template_available: detail.template_available,
          document_format: detail.document_format,
          verification_required: detail.verification_required,
          validity_period: detail.validity_period,
          embassy_notes: detail.embassy_notes,
        }));
        const admin = getSupabaseAdmin();
        const { error: clErr } = await admin.from('checklist_items').insert(rows);
        if (!clErr) {
          finalChecklist = await VCMSDB.getChecklistItems(cleanId);
        }
      }
    }

    // Load extractions for all documents in this case
    const extractionsList = [];
    for (const doc of documents) {
      const exts = await VCMSDB.getExtractions(doc.id);
      extractionsList.push(...exts);
    }

    return NextResponse.json({
      success: true,
      case: visaCase,
      applicant,
      checklist: finalChecklist,
      documents,
      notes,
      auditLogs,
      extractions: extractionsList,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Add related records (notes, audit logs, documents)
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cleanId = await resolveCaseId(id);
    if (!cleanId) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }
    const body = await req.json();
    const { action } = body;

    if (action === 'add_note') {
      const { note, userId } = body;
      if (!note) return NextResponse.json({ error: 'Missing note' }, { status: 400 });
      const newNote = await VCMSDB.addNote(cleanId, note, userId || 'system');
      return NextResponse.json({ success: true, note: newNote });
    }

    if (action === 'add_audit_log') {
      const { eventType, description, performedBy } = body;
      if (!eventType || !description) {
        return NextResponse.json({ error: 'Missing eventType or description' }, { status: 400 });
      }
      const newLog = await VCMSDB.addAuditLog(cleanId, eventType, description, performedBy || 'system');
      return NextResponse.json({ success: true, auditLog: newLog });
    }

    if (action === 'add_document') {
      const { documentType, fileUrl } = body;
      if (!documentType || !fileUrl) {
        return NextResponse.json({ error: 'Missing documentType or fileUrl' }, { status: 400 });
      }
      const newDoc = await VCMSDB.addDocument(cleanId, documentType, fileUrl);
      return NextResponse.json({ success: true, document: newDoc });
    }

    if (action === 'add_extraction') {
      const { documentId, fieldName, fieldValue, confidenceScore } = body;
      if (!documentId || !fieldName || fieldValue === undefined) {
        return NextResponse.json({ error: 'Missing documentId, fieldName or fieldValue' }, { status: 400 });
      }
      const newExt = await VCMSDB.addExtraction({
        document_id: documentId,
        field_name: fieldName,
        field_value: fieldValue,
        confidence_score: confidenceScore ?? 100,
      });
      return NextResponse.json({ success: true, extraction: newExt });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH: Update status values (case status, checklist status, doc review, extraction values)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const cleanId = await resolveCaseId(id);
    if (!cleanId) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }
    const body = await req.json();
    const { action } = body;

    if (action === 'update_case_status') {
      const { status } = body;
      if (!status) return NextResponse.json({ error: 'Missing status' }, { status: 400 });
      const updated = await VCMSDB.updateCaseStatus(cleanId, status);
      return NextResponse.json({ success: true, case: updated });
    }

    if (action === 'update_checklist_status') {
      const { itemId, status, userId } = body;
      if (!itemId || !status) {
        return NextResponse.json({ error: 'Missing itemId or status' }, { status: 400 });
      }
      const updated = await VCMSDB.updateChecklistStatus(itemId, status, userId);
      return NextResponse.json({ success: true, checklistItem: updated });
    }

    if (action === 'update_document_review') {
      const { documentId, status } = body;
      if (!documentId || !status) {
        return NextResponse.json({ error: 'Missing documentId or status' }, { status: 400 });
      }
      const updated = await VCMSDB.updateDocumentReviewStatus(documentId, status);
      return NextResponse.json({ success: true, document: updated });
    }

    if (action === 'update_document_ocr_status') {
      const { documentId, status } = body;
      if (!documentId || !status) {
        return NextResponse.json({ error: 'Missing documentId or status' }, { status: 400 });
      }
      const updated = await VCMSDB.updateDocumentOcrStatus(documentId, status);
      return NextResponse.json({ success: true, document: updated });
    }

    if (action === 'update_extraction_value') {
      const { extractionId, value } = body;
      if (!extractionId || value === undefined) {
        return NextResponse.json({ error: 'Missing extractionId or value' }, { status: 400 });
      }
      const updated = await VCMSDB.updateExtractionValue(extractionId, value);
      return NextResponse.json({ success: true, extraction: updated });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
