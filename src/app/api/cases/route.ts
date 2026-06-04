import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  const cases = await VCMSDB.getCases();
  return NextResponse.json({ cases });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  for (const f of ['applicant_id', 'country', 'visa_type', 'travel_date']) {
    if (!body[f]) return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
  }
  const newCase = await VCMSDB.addCase({
    applicant_id: body.applicant_id,
    country: body.country,
    visa_type: body.visa_type,
    assigned_user: body.assigned_user ?? null,
    travel_date: body.travel_date,
    fee_amount: body.fee_amount,
    revenue_recognized: body.revenue_recognized
  });
  return NextResponse.json({ case: newCase }, { status: 201 });
}
