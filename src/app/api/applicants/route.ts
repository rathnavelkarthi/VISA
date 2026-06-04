import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB, type Applicant } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  const applicants = await VCMSDB.getApplicants();
  return NextResponse.json({ applicants });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  for (const f of ['name', 'passport_number', 'dob', 'nationality']) {
    if (!body[f]) return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
  }

  // Duplicate name check: Append date of birth if applicant name already exists in DB
  const existingApplicants = await VCMSDB.getApplicants();
  const isDuplicateName = existingApplicants.some(
    (a) => a.name.trim().toLowerCase() === body.name.trim().toLowerCase()
  );
  const finalName = isDuplicateName ? `${body.name.trim()} - ${body.dob}` : body.name.trim();

  const applicant = await VCMSDB.addApplicant({
    name: finalName,
    passport_number: body.passport_number,
    dob: body.dob,
    nationality: body.nationality,
    phone: body.phone || '',
    email: body.email || '',
    address: body.address || '',
    lead_status: body.lead_status as Applicant['lead_status'] | undefined,
    age: body.age,
    marital_status: body.marital_status,
    occupation: body.occupation,
    monthly_income: body.monthly_income,
    travel_history_count: body.travel_history_count
  });
  return NextResponse.json({ applicant }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  if (body.lead_status) {
    const applicant = await VCMSDB.updateApplicantLeadStatus(body.id, body.lead_status);
    return NextResponse.json({ applicant });
  }
  const applicant = await VCMSDB.updateApplicantEligibility(body.id, {
    age: body.age,
    marital_status: body.marital_status,
    occupation: body.occupation,
    monthly_income: body.monthly_income,
    travel_history_count: body.travel_history_count
  });
  return NextResponse.json({ applicant });
}
