import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

// Heuristic offline analyzer — runs without an LLM API key
function heuristicAnalyze(text: string): { grounds: string[]; fixes: string[]; severity: 'low' | 'medium' | 'high' } {
  const t = text.toLowerCase();
  const grounds: string[] = [];
  const fixes: string[] = [];
  let severity: 'low' | 'medium' | 'high' = 'medium';

  if (/214\(?b\)?|home ties|ties to|return|intention to depart/.test(t)) {
    grounds.push('Insufficient proof of return / weak home-country ties (INA §214(b))');
    fixes.push('Provide updated employment letter on company letterhead with role, tenure and salary');
    fixes.push('Include property ownership documents (sale deed, latest tax receipt)');
    fixes.push('Add sworn family responsibility affidavit (spouse, dependents)');
  }
  if (/financial|funds|bank|insufficient money|inadequate funds/.test(t)) {
    grounds.push('Inadequate financial standing');
    fixes.push('Submit 6-month bank statements showing consistent salary credits + healthy avg balance');
    fixes.push('Attach ITR for last 2-3 financial years');
  }
  if (/fraud|misrepresent|false document|forgery/.test(t)) {
    grounds.push('Concerns over document authenticity');
    fixes.push('Re-submit only embassy-certified true copies; have notary attest critical documents');
    severity = 'high';
  }
  if (/travel history|first time|no prior travel/.test(t)) {
    grounds.push('Limited prior international travel history');
    fixes.push('Build short prior travel history — e.g. Singapore, UAE, or Thailand leisure trip');
  }
  if (/purpose|itinerary|unclear|vague/.test(t)) {
    grounds.push('Unclear travel purpose or itinerary');
    fixes.push('Provide day-by-day itinerary with confirmed hotel + flight reservations');
    fixes.push('Add embassy-addressed cover letter explaining purpose & sponsor (if any)');
  }
  if (grounds.length === 0) {
    grounds.push('Refusal grounds could not be confidently classified from text');
    fixes.push('Schedule a counseling session with case officer to review original refusal letter manually');
    severity = 'low';
  }
  return { grounds, fixes, severity };
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { case_id, applicant_id, file_url, raw_text } = body;
  if (!case_id || !applicant_id || !raw_text) {
    return NextResponse.json({ error: 'case_id, applicant_id, raw_text required' }, { status: 400 });
  }

  // If an LLM key is configured, the same heuristic still acts as a deterministic fallback.
  const { grounds, fixes, severity } = heuristicAnalyze(raw_text);

  const analysis = await VCMSDB.createRefusalAnalysis({
    case_id,
    applicant_id,
    file_url: file_url || '',
    raw_text,
    parsed_grounds: grounds,
    corrective_steps: fixes,
    severity
  });

  return NextResponse.json({ analysis }, { status: 201 });
}
