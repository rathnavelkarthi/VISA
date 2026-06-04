import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

async function resolveCaseId(paramId: string): Promise<string | null> {
  const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (UUID_RX.test(paramId)) {
    return paramId;
  }

  const applicants = await VCMSDB.getApplicants();
  const getSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const matchingApplicant = applicants.find(a => getSlug(a.name) === paramId.toLowerCase().trim());
  if (!matchingApplicant) return null;

  const cases = await VCMSDB.getCases();
  const applicantCases = cases.filter(c => c.applicant_id === matchingApplicant.id);
  if (applicantCases.length === 0) return null;

  return applicantCases[0].id;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cleanId = await resolveCaseId(id);
  if (!cleanId) {
    return NextResponse.json({ error: 'Case not found' }, { status: 404 });
  }
  return NextResponse.json({ analyses: await VCMSDB.getRefusalAnalyses(cleanId) });
}
