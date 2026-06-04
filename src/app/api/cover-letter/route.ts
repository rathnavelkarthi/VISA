import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

const LETTER_TEMPLATES = {
  tourist: (applicant: string, country: string, travelDate: string, fee: string) => `# Cover Letter — Tourist Visa Application

To: The Visa Officer
${country} Embassy / Consulate
[City, India]

Date: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}

**Subject:** Application for Tourist Visa to ${country}

Dear Sir/Madam,

I, **${applicant}**, an Indian national, respectfully submit my application for a short-term tourist visa to ${country}. My intended travel date is **${travelDate}**, for a maximum stay of 14 nights, to experience the country's cultural and historical landmarks.

**Purpose of Visit:** Leisure tourism only. A detailed day-by-day itinerary has been attached with confirmed hotel bookings and round-trip flight reservations.

**Financial Standing:** Self-funded. Total estimated trip budget is approximately ₹${fee}. Six months of bank statements, last two years of ITR, and salary slips are enclosed as proof of stable income and adequate funds.

**Ties to Home Country:** I am in continuous employment with my employer, hold residential property in India, and have immediate family dependents — all of which confirm my intent to return to India on or before the visa expiry.

**Travel Insurance & Health Cover:** Schengen-equivalent travel insurance has been purchased and is attached.

I confirm that all information furnished above is true to the best of my knowledge and request you to consider my application favourably.

Yours sincerely,
${applicant}
`,
  business: (applicant: string, country: string, travelDate: string) => `# Cover Letter — Business Visa Application

To: The Visa Officer
${country} Embassy / Consulate
[City, India]

Date: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}

**Subject:** Application for Business Visa to ${country}

Dear Sir/Madam,

I, **${applicant}**, write to apply for a short-term business visa to ${country}. My planned travel date is **${travelDate}** and the maximum stay is up to 10 nights.

**Purpose:** Attend client meetings, partner discussions, and a technology conference. A formal invitation letter from the host company on official letterhead is attached, along with the conference registration confirmation.

**Sponsorship:** All travel expenses (flights, accommodation, local transport, per-diem) will be borne by my employer. A letter from my employer confirming sponsorship and onward employment, signed by an authorised signatory, is attached.

**Ties to Home Country:** I continue to be in permanent employment, with family dependents and immovable property in India, ensuring my return immediately after the business engagement.

I would be grateful if you could process my application at the earliest. All supporting documents — employment letter, invitation letter, recent bank statements, ITR, return flight booking, and hotel reservation — are enclosed.

Yours sincerely,
${applicant}
`,
  invitation: (applicant: string, country: string, travelDate: string) => `# Invitation Visa — Cover Letter

To: The Visa Officer
${country} Embassy / Consulate
[City, India]

Date: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}

**Subject:** Visa Application — Travel on Personal Invitation

Dear Sir/Madam,

I, **${applicant}**, am applying for a short-term visit visa to ${country} on the personal invitation of my [relative/friend], whose notarised invitation letter is attached as Annexure A.

**Purpose of Visit:** To meet family/relatives and spend [number] days at the inviting party's residence at the address mentioned in the invitation. Planned travel date: **${travelDate}**.

**Host Sponsorship:** Accommodation will be provided by the host at no cost to me. The host's identity documents, residence proof, and last six months of bank statements are enclosed as Annexure B–D.

**My Financial Standing & Ties to India:** I am in stable employment; my recent salary slips, last two years of ITR, and bank statements are enclosed. I own immovable property in India and have immediate family responsibilities — providing strong assurance that I will return on or before the visa expiry.

**Return Travel:** A confirmed round-trip flight reservation is attached.

I respectfully request that you consider my application favourably.

Yours sincerely,
${applicant}
`
};

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { case_id, type } = body as { case_id: string; type: 'tourist' | 'business' | 'invitation' };
  if (!case_id || !type) return NextResponse.json({ error: 'case_id and type required' }, { status: 400 });
  if (!['tourist', 'business', 'invitation'].includes(type)) return NextResponse.json({ error: 'type must be tourist|business|invitation' }, { status: 400 });

  const c = await VCMSDB.getCaseById(case_id);
  if (!c) return NextResponse.json({ error: 'Case not found' }, { status: 404 });
  const applicants = await VCMSDB.getApplicants();
  const applicant = applicants.find(a => a.id === c.applicant_id);
  const name = applicant?.name || 'Applicant';
  const fee = (c.fee_amount || 100000).toLocaleString('en-IN');

  const tmpl = LETTER_TEMPLATES[type];
  const body_md = tmpl(name, c.country, c.travel_date, fee);

  const letter = await VCMSDB.addCoverLetter({ case_id, type, body_md });
  return NextResponse.json({ letter }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const caseId = searchParams.get('case_id');
  return NextResponse.json({ letters: await VCMSDB.getCoverLetters(caseId || undefined) });
}
