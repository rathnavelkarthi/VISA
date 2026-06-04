'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/sidebar';
import type { Applicant, VisaCase } from '@/lib/db';

export default function TravelRefusalsIndexPage() {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [cases, setCases] = useState<VisaCase[]>([]);

  useEffect(() => {
    fetch('/api/applicants').then(r => r.json()).then(({ applicants }) => setApplicants(applicants || [])).catch(() => setApplicants([]));
    fetch('/api/cases').then(r => r.json()).then(({ cases }) => setCases(cases || [])).catch(() => setCases([]));
  }, []);

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <div className="m-stripe w-32 mb-4" />
        <h1 className="text-2xl font-display font-bold uppercase tracking-widest text-white mb-2">Travel & Refusals</h1>
        <p className="text-xs text-muted uppercase tracking-wider mb-6">Manage applicant travel records and analyze visa refusal letters</p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-hairline bg-surface-card p-5 rounded-none">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Travel Histories (by Applicant)</h2>
            <ul className="divide-y divide-hairline">
              {applicants.map(a => (
                <li key={a.id}>
                  <Link href={`/applicants/${a.id}/travel`} className="flex items-center justify-between py-3 hover:bg-canvas px-2 -mx-2 transition-colors">
                    <span className="text-sm text-white">{a.name}</span>
                    <span className="text-[10px] uppercase tracking-widest text-muted">View →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-hairline bg-surface-card p-5 rounded-none">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Refusal Analyses (by Case)</h2>
            <ul className="divide-y divide-hairline">
              {cases.map(c => (
                <li key={c.id}>
                  <Link href={`/cases/${c.id}/refusal`} className="flex items-center justify-between py-3 hover:bg-canvas px-2 -mx-2 transition-colors">
                    <span className="text-sm text-white">{c.country} · {c.visa_type}</span>
                    <span className="text-[10px] uppercase tracking-widest text-muted">Analyze →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
