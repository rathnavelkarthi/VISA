import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const caseId = searchParams.get('case_id');
  const messages = caseId ? await VCMSDB.listMessagesByCase(caseId) : await VCMSDB.getMessages();
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  for (const f of ['case_id', 'applicant_phone', 'template_id', 'body']) {
    if (!body[f]) return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
  }
  const msg = await VCMSDB.addMessage({
    case_id: body.case_id,
    applicant_phone: body.applicant_phone,
    template_id: body.template_id,
    body: body.body
  });
  return NextResponse.json({ message: msg }, { status: 201 });
}
