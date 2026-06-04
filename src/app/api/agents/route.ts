import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  const agents = await VCMSDB.getAgents();
  const referrals = await VCMSDB.getReferrals();
  const enriched = agents.map(a => {
    const mine = referrals.filter(r => r.agent_id === a.id);
    return {
      ...a,
      total_referrals: mine.length,
      total_commission: mine.reduce((s, r) => s + r.commission_amount, 0),
      unpaid: mine.filter(r => !r.paid).reduce((s, r) => s + r.commission_amount, 0)
    };
  });
  return NextResponse.json({ agents: enriched });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  for (const f of ['name', 'city', 'commission_rate', 'contact']) {
    if (body[f] === undefined || body[f] === null || body[f] === '') {
      return NextResponse.json({ error: `Missing ${f}` }, { status: 400 });
    }
  }
  const agent = await VCMSDB.addAgent({
    name: body.name,
    city: body.city,
    commission_rate: Number(body.commission_rate),
    contact: body.contact
  });
  return NextResponse.json({ agent }, { status: 201 });
}
