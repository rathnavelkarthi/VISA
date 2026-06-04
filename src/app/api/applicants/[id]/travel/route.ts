import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json({ records: await VCMSDB.getTravelRecords(id) });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const required = ['country', 'visa_type', 'entry_date', 'exit_date', 'status'];
  for (const f of required) {
    if (!body[f]) return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
  }
  if (new Date(body.entry_date) > new Date(body.exit_date) && body.status !== 'Rejected') {
    return NextResponse.json({ error: 'entry_date must be ≤ exit_date' }, { status: 400 });
  }
  const record = await VCMSDB.addTravelRecord({
    applicant_id: id,
    country: body.country,
    visa_type: body.visa_type,
    entry_date: body.entry_date,
    exit_date: body.exit_date,
    status: body.status,
    rejection_reason: body.rejection_reason,
    notes: body.notes
  });
  return NextResponse.json({ record }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const record = await VCMSDB.updateTravelRecord(body.id, body);
  return NextResponse.json({ record });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const recordId = searchParams.get('record_id');
  if (!recordId) return NextResponse.json({ error: 'Missing record_id' }, { status: 400 });
  await VCMSDB.deleteTravelRecord(recordId);
  return NextResponse.json({ ok: true });
}
