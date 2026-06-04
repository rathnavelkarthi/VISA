import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ appointments: await VCMSDB.getAppointments() });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  for (const f of ['case_id', 'type', 'scheduled_at', 'location']) {
    if (!body[f]) return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
  }
  if (!['vfs', 'biometrics', 'interview'].includes(body.type)) {
    return NextResponse.json({ error: 'type must be vfs|biometrics|interview' }, { status: 400 });
  }
  const appt = await VCMSDB.addAppointment({
    case_id: body.case_id,
    type: body.type,
    scheduled_at: body.scheduled_at,
    location: body.location,
    status: body.status || 'scheduled',
    notes: body.notes
  });
  return NextResponse.json({ appointment: appt }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const updated = await VCMSDB.updateAppointment(body.id, body);
  return NextResponse.json({ appointment: updated });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await VCMSDB.deleteAppointment(id);
  return NextResponse.json({ ok: true });
}
