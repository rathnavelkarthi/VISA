import { NextRequest, NextResponse } from 'next/server';
import { OCRExtractionService } from '@/lib/ocr-processor';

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
