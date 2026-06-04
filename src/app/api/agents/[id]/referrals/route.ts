import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const referrals = await VCMSDB.getReferrals(id);
  const totals = {
    count: referrals.length,
    total_commission: referrals.reduce((s, r) => s + r.commission_amount, 0),
    unpaid: referrals.filter(r => !r.paid).reduce((s, r) => s + r.commission_amount, 0)
  };
  return NextResponse.json({ referrals, totals });
}
