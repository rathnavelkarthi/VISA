'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Sidebar from '@/components/sidebar';
import RefusalUploader from '@/components/refusal-uploader';
import type { RefusalAnalysis, VisaCase } from '@/lib/db';

export default function CaseRefusalPage() {
  const { id } = useParams<{ id: string }>();
  const [analyses, setAnalyses] = useState<RefusalAnalysis[]>([]);
  const [caseData, setCaseData] = useState<VisaCase | null>(null);
  const [active, setActive] = useState<RefusalAnalysis | null>(null);

  async function refresh() {
    const res = await fetch(`/api/cases/${id}/refusal`);
    const { analyses } = await res.json();
    setAnalyses(analyses);
    if (analyses.length && !active) setActive(analyses[0]);
  }

  useEffect(() => {
    if (!id) return;
    fetch('/api/cases')
      .then(r => r.json())
      .then(({ cases }) => {
        const list = (cases || []) as VisaCase[];
        setCaseData(list.find(c => c.id === id) || null);
      })
      .catch(() => setCaseData(null));
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function severityClass(s: 'low' | 'medium' | 'high') {
    return s === 'high' ? 'bg-m-red text-white'
      : s === 'medium' ? 'bg-amber-600 text-white'
      : 'bg-m-blue-light text-white';
  }

  // Color-blind safe: pair color with a one-letter prefix glyph (L · M · H).
  function severityLabel(s: 'low' | 'medium' | 'high') {
    const glyph = s === 'high' ? 'H' : s === 'medium' ? 'M' : 'L';
    return `${glyph} · ${s.toUpperCase()}`;
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <div className="m-stripe w-32 mb-4" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold uppercase tracking-widest text-white">Refusal Analysis</h1>
            <p className="text-xs text-muted uppercase tracking-wider mt-1">
              {caseData ? `${caseData.country} · ${caseData.visa_type}` : 'Loading…'}
            </p>
          </div>
          <Link href={`/cases/${id}`} className="text-xs uppercase tracking-widest text-muted hover:text-white">← Back to Case</Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <RefusalUploader caseId={id!} applicantId={caseData?.applicant_id || ''} onAnalyzed={a => { setActive(a); refresh(); }} />
            <div className="border border-hairline bg-surface-card p-5 rounded-none">
              <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Previous Analyses</h3>
              {analyses.length === 0 && <p className="text-[10px] uppercase tracking-widest text-muted">None yet</p>}
              <ul className="space-y-2">
                {analyses.map(a => (
                  <li key={a.id}>
                    <button onClick={() => setActive(a)}
                      className={`w-full text-left text-xs uppercase tracking-wider px-3 py-2 border-l-2 ${active?.id === a.id ? 'border-white bg-canvas text-white' : 'border-transparent text-muted hover:text-white'} rounded-none`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono normal-case">{new Date(a.analyzed_at).toLocaleDateString()}</span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 ${severityClass(a.severity)} rounded-none font-mono`}>{severityLabel(a.severity)}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            {active ? (
              <>
                <div className="border border-hairline bg-surface-card p-5 rounded-none">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-white">Grounds for Refusal</h3>
                    <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 ${severityClass(active.severity)} rounded-none font-mono`}>{severityLabel(active.severity)}</span>
                  </div>
                  <ul className="space-y-2">
                    {active.parsed_grounds.map((g, i) => (
                      <li key={i} className="text-sm text-white flex gap-2"><span className="text-m-red">•</span><span>{g}</span></li>
                    ))}
                  </ul>
                </div>
                <div className="border border-hairline bg-surface-card p-5 rounded-none">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Recommended Corrective Steps</h3>
                  <ol className="space-y-2">
                    {active.corrective_steps.map((s, i) => (
                      <li key={i} className="text-sm text-white flex gap-3">
                        <span className="text-m-blue-light font-mono font-bold w-6 flex-shrink-0">{(i + 1).toString().padStart(2, '0')}</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </>
            ) : (
              <div className="border border-hairline bg-surface-card p-10 text-center rounded-none">
                <p className="text-xs uppercase tracking-widest text-muted">Upload a refusal letter to begin analysis</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
