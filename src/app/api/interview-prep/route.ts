import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

interface Q { q: string; suggested_answer: string }

function generateQuestions(country: string, visaType: string, applicantName: string, travelDate: string): Q[] {
  const base: Q[] = [
    { q: `Why are you visiting ${country}?`, suggested_answer: `Short leisure / business travel to experience ${country}'s key cities and attractions. Be brief, confident, and consistent with your cover letter.` },
    { q: 'How long will you stay?', suggested_answer: `Approximately 10–14 days, departing on ${travelDate}, returning to India as per the confirmed return ticket on file.` },
    { q: 'Who is paying for the trip?', suggested_answer: 'I am self-funding the trip from personal savings (bank statements attached). For business trips, the employer is sponsoring travel + per-diem.' },
    { q: 'What do you do for a living?', suggested_answer: 'State current role, employer, tenure, and salary briefly. Match the employment letter exactly.' },
    { q: 'Have you traveled abroad before?', suggested_answer: 'Mention prior visas truthfully (e.g., Singapore 2025, Schengen 2025). If first-time, state that India has been your continuous residence.' },
    { q: 'Where will you stay?', suggested_answer: 'At [Hotel name], booking confirmation attached. Provide the city/locality without reading from notes.' },
    { q: 'Do you have family in your home country?', suggested_answer: 'Yes — spouse / parents / children residing at my permanent address. This establishes strong ties to India.' },
    { q: 'Will you return to India after your trip?', suggested_answer: 'Yes — confirmed by my return ticket, employment continuation letter, property ownership, and family responsibilities in India.' },
    { q: `Why ${country} and not somewhere else?`, suggested_answer: `Mention 1–2 specific landmarks or experiences unique to ${country}. Sound genuinely interested, not rehearsed.` },
    { q: 'Do you know anyone in your destination country?', suggested_answer: 'Be truthful. If yes, name the host/relative and produce invitation/contact details. If no, say "No, this is purely a tourist visit."' }
  ];

  if (visaType.toLowerCase().includes('business')) {
    base.push({ q: 'Who are you meeting at the destination?', suggested_answer: 'Name the host company, contact person, and attach the invitation letter.' });
    base.push({ q: 'What is the business engagement about?', suggested_answer: 'Briefly describe (1 sentence) — e.g., partner technology review, contract negotiation, or conference attendance.' });
  }
  if (visaType.toLowerCase().includes('student')) {
    base.push({ q: 'What course are you enrolling in?', suggested_answer: 'Course name, university, duration, and confirmation of admission letter.' });
    base.push({ q: 'How will you fund your studies?', suggested_answer: 'Personal/family funds, education loan sanction letter, or scholarship details (attach bank/loan docs).' });
  }
  if (country.toLowerCase().includes('united states') || country.toLowerCase().includes('us')) {
    base.push({ q: 'Do you intend to immigrate to the United States?', suggested_answer: 'No. This is a short visit only; I will return to India at the end of my authorised stay.' });
  }

  return base;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { case_id, country, visa_type } = body;
  if (!case_id || !country || !visa_type) return NextResponse.json({ error: 'case_id, country, visa_type required' }, { status: 400 });

  const c = await VCMSDB.getCaseById(case_id);
  if (!c) return NextResponse.json({ error: 'Case not found' }, { status: 404 });
  const applicants = await VCMSDB.getApplicants();
  const applicant = applicants.find(a => a.id === c.applicant_id);

  const questions = generateQuestions(country, visa_type, applicant?.name || 'Applicant', c.travel_date);
  const prep = await VCMSDB.addInterviewPrep({ case_id, country, visa_type, questions });
  return NextResponse.json({ prep }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const caseId = searchParams.get('case_id');
  return NextResponse.json({ preps: await VCMSDB.getInterviewPreps(caseId || undefined) });
}
