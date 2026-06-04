import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const BUCKET = 'case-documents';
const TTL_SECONDS = 300;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = getSupabaseAdmin();

  const { data: doc, error } = await admin
    .from('documents')
    .select('storage_path')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const row = doc as { storage_path: string | null } | null;
  if (!row || !row.storage_path) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const { data: signed, error: signErr } = await admin
    .storage
    .from(BUCKET)
    .createSignedUrl(row.storage_path, TTL_SECONDS);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json({ error: signErr?.message || 'Failed to create signed URL' }, { status: 500 });
  }

  const expires_at = new Date(Date.now() + TTL_SECONDS * 1000).toISOString();
  return NextResponse.json({ url: signed.signedUrl, expires_at });
}
