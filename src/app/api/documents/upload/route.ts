import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const ALLOWED_MIME = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const MAX_BYTES = 50 * 1024 * 1024; // 50 MB
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET = 'case-documents';

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
  }

  const file = form.get('file');
  const caseId = (form.get('case_id') || '').toString();
  const documentType = (form.get('document_type') || '').toString();

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 });
  }
  if (!UUID_RX.test(caseId)) {
    return NextResponse.json({ error: 'case_id must be a valid uuid' }, { status: 400 });
  }
  if (!documentType) {
    return NextResponse.json({ error: 'Missing document_type' }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json({ error: `Unsupported mime type: ${file.type}` }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File exceeds 50 MB limit' }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const docId = randomUUID();
  const safeName = file.name.replace(/[^\w.\-]+/g, '_');
  const storagePath = `${caseId}/${docId}/${safeName}`;

  const arrayBuf = await file.arrayBuffer();
  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(storagePath, new Uint8Array(arrayBuf), {
      contentType: file.type,
      upsert: false
    });
  if (upErr) {
    return NextResponse.json({ error: `Upload failed: ${upErr.message}` }, { status: 500 });
  }

  const { data: docRow, error: insErr } = await admin
    .from('documents')
    .insert({
      id: docId,
      case_id: caseId,
      document_type: documentType,
      file_url: storagePath,
      storage_path: storagePath,
      mime_type: file.type,
      file_size_bytes: file.size,
      ocr_status: 'pending',
      review_status: 'pending'
    })
    .select()
    .single();

  if (insErr || !docRow) {
    // Best-effort cleanup of the orphaned object
    await admin.storage.from(BUCKET).remove([storagePath]).catch(() => {});
    return NextResponse.json({ error: `DB insert failed: ${insErr?.message || 'unknown'}` }, { status: 500 });
  }

  // Mark matching checklist item as Uploaded
  const { data: cli } = await admin
    .from('checklist_items')
    .select('id')
    .eq('case_id', caseId)
    .eq('document_name', documentType)
    .maybeSingle();
  if (cli && (cli as { id: string }).id) {
    await admin.from('checklist_items').update({ status: 'Uploaded' }).eq('id', (cli as { id: string }).id);
  }

  return NextResponse.json({ document: docRow }, { status: 201 });
}
