import { NextRequest, NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

function monthKey(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month') || monthKey(new Date());
  const cases = await VCMSDB.getCases();

  // Real metrics only — no fabricated fallbacks. Empty DB returns zeros + has_data flag.
  const monthCases = cases.filter(c => c.created_at.startsWith(month));
  const apps_count = monthCases.length;
  const revenue_inr = monthCases.reduce((s, c) => s + (c.fee_amount || 0), 0);
  const approvals = monthCases.filter(c => c.status === 'Approved').length;
  const total_completed = monthCases.filter(c => ['Approved', 'Rejected'].includes(c.status)).length;
  const success_rate = total_completed ? Math.round((approvals / total_completed) * 100) : 0;

  // 6-month trend — real data only. No synthetic noise.
  const now = new Date(month + '-01');
  const monthly_trend: { month: string; revenue: number; apps: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(d);
    const mc = cases.filter(c => c.created_at.startsWith(key));
    monthly_trend.push({
      month: key,
      revenue: mc.reduce((s, c) => s + (c.fee_amount || 0), 0),
      apps: mc.length
    });
  }

  // Top countries — real aggregation only.
  const countryAgg = new Map<string, { apps: number; revenue: number }>();
  cases.forEach(c => {
    const a = countryAgg.get(c.country) || { apps: 0, revenue: 0 };
    a.apps += 1;
    a.revenue += c.fee_amount || 0;
    countryAgg.set(c.country, a);
  });
  const top_countries = Array.from(countryAgg.entries())
    .map(([country, agg]) => ({ country, ...agg }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const has_data = cases.length > 0;

  return NextResponse.json({
    month, apps_count, revenue_inr, approvals, success_rate, monthly_trend, top_countries, has_data
  });
}
