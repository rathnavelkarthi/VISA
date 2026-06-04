import { NextRequest, NextResponse } from 'next/server';
import { OCRExtractionService } from '@/lib/ocr-processor';
import { getSupabaseAdmin } from '@/lib/supabase-server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentId, documentType, fileUrl } = body;

    if (!documentId || !documentType || !fileUrl) {
      return NextResponse.json(
        { error: 'Missing documentId, documentType or fileUrl' },
        { status: 400 }
      );
    }

    // Trigger OCR parsing
    const fields = await OCRExtractionService.extract(fileUrl, documentType);

    const admin = getSupabaseAdmin();

    // Persist fields to database
    const rows = Object.entries(fields).map(([name, data]) => ({
      document_id: documentId,
      field_name: name,
      field_value: data.value,
      confidence_score: data.confidence,
    }));

    if (rows.length > 0) {
      const { error: insErr } = await admin.from('ocr_extractions').insert(rows);
      if (insErr) {
        console.error('Error inserting OCR extractions:', insErr.message);
      }
    }

    // Mark document OCR status as completed
    await admin
      .from('documents')
      .update({ ocr_status: 'completed' })
      .eq('id', documentId);

    return NextResponse.json({
      success: true,
      documentId,
      documentType,
      fields,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
