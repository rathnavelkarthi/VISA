'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/sidebar';

interface Metrics {
  month: string;
  apps_count: number;
  revenue_inr: number;
  approvals: number;
  success_rate: number;
  monthly_trend: { month: string; revenue: number; apps: number }[];
  top_countries: { country: string; apps: number; revenue: number }[];
  has_data: boolean;
}

const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

function SkeletonRow({ w = 'w-24', h = 'h-3' }: { w?: string; h?: string }) {
  return <div className={`${w} ${h} bg-hairline rounded-none animate-pulse`} />;
}

export default function RevenuePage() {
  const [m, setM] = useState<Metrics | null>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  useEffect(() => {
    fetch(`/api/revenue/metrics?month=${month}`).then(r => r.json()).then(setM);
  }, [month]);

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        {/* Revenue leads with a KPI hero, breaking the m-stripe → H1 → toolbar template. */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 mb-8 items-end border-b border-hairline pb-6">
          <div>
            <span className="text-[11px] text-muted tracking-wider">Revenue · {month}</span>
            <div className="mt-2 flex items-baseline gap-6">
              <span className="text-5xl font-display font-bold text-white leading-none">
                {m ? (m.has_data ? inr(m.revenue_inr) : '—') : <SkeletonRow w="w-48" h="h-12" />}
              </span>
              <span className="text-xs text-muted tracking-wider">
                {m ? `${m.apps_count} apps · ${m.approvals} approvals · ${m.success_rate}% success` : <SkeletonRow w="w-40" />}
              </span>
            </div>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-muted tracking-wider">Month</span>
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              className="rounded-none bg-surface-card border border-hairline text-white text-xs px-3 py-2 font-mono focus-ring-bmw"
            />
          </label>
        </div>

        {/* Empty-state banner — no fabricated numbers. */}
        {m && !m.has_data && (
          <div className="rounded-none border border-hairline border-l-4 border-l-m-blue-light bg-surface-card p-5 mb-6">
            <div className="text-[10px] font-bold uppercase tracking-widest text-m-blue-light mb-1">No cases yet</div>
            <p className="text-sm text-body">
              Revenue metrics will appear once you create your first case. KPIs above show real values only — no demo data.
            </p>
          </div>
        )}

        {/* KPI grid — real values or em-dash placeholders. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Apps This Month', value: m?.apps_count, accent: 'border-l-m-blue-light' },
            { label: 'Revenue', value: m ? inr(m.revenue_inr) : null, accent: 'border-l-m-blue-dark' },
            { label: 'Approvals', value: m?.approvals, accent: 'border-l-emerald-500' },
            { label: 'Success Rate', value: m ? `${m.success_rate}%` : null, accent: 'border-l-m-red' }
          ].map(k => (
            <div key={k.label} className={`rounded-none border border-hairline border-l-4 ${k.accent} bg-surface-card p-5`}>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">{k.label}</div>
              <div className="text-2xl font-display font-bold text-white">
                {m ? (m.has_data && k.value !== undefined && k.value !== null && k.value !== 0 && k.value !== '0%' ? k.value : '—') : <SkeletonRow w="w-16" h="h-7" />}
              </div>
            </div>
          ))}
        </div>

        {/* Trend bar chart — token-driven, no inline hex. */}
        <div className="rounded-none border border-hairline bg-surface-card p-5 mb-6">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-4">6-Month Revenue Trend</h3>
          {m && m.has_data ? (
            <svg viewBox="0 0 600 220" className="w-full h-56 font-mono">
              {m.monthly_trend.map((t, i) => {
                const maxRevenue = Math.max(...m.monthly_trend.map(x => x.revenue), 1);
                const x = 30 + i * 95;
                const h = (t.revenue / maxRevenue) * 160;
                const y = 180 - h;
                const isCurrent = i === 5;
                return (
                  <g key={t.month}>
                    <rect x={x} y={y} width={60} height={h} fill={isCurrent ? 'var(--color-m-red)' : 'var(--color-m-blue-dark)'} />
                    <text x={x + 30} y={y - 5} fill="var(--color-body-strong)" fontSize="9" textAnchor="middle">{Math.round(t.revenue / 1000)}K</text>
                    <text x={x + 30} y={200} fill="var(--color-muted)" fontSize="9" textAnchor="middle" letterSpacing="1">{t.month.slice(2)}</text>
                    <text x={x + 30} y={215} fill="var(--color-hairline)" fontSize="8" textAnchor="middle">{t.apps} apps</text>
                  </g>
                );
              })}
            </svg>
          ) : m ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-muted">
              <span className="text-[10px] font-bold uppercase tracking-widest">No trend data</span>
              <span className="text-xs">Chart populates after 1+ completed case</span>
            </div>
          ) : (
            <div className="h-56 flex items-end gap-4 px-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonRow key={i} w="w-12" h={`h-${20 + (i % 4) * 8}`} />
              ))}
            </div>
          )}
        </div>

        {/* Top countries */}
        <div className="rounded-none border border-hairline bg-surface-card p-5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-4">Top Countries by Revenue</h3>
          {m && m.top_countries.length > 0 ? (
            <table className="w-full">
              <thead className="border-b border-hairline">
                <tr>
                  {['Country', 'Apps', 'Revenue', 'Avg Fee'].map(h => (
                    <th key={h} className="text-left text-[11px] text-muted px-3 py-2 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.top_countries.map(c => (
                  <tr key={c.country} className="border-b border-hairline">
                    <td className="px-3 py-3 text-sm text-white">{c.country}</td>
                    <td className="px-3 py-3 text-xs font-mono text-white">{c.apps}</td>
                    <td className="px-3 py-3 text-xs font-mono text-m-blue-light">{inr(c.revenue)}</td>
                    <td className="px-3 py-3 text-xs font-mono text-muted">{inr(Math.round(c.revenue / Math.max(c.apps, 1)))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : m ? (
            <p className="text-xs text-muted py-6 text-center">No country data yet — create cases to populate this table.</p>
          ) : (
            <div className="space-y-2 py-3">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} w="w-full" h="h-4" />)}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
