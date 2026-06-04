'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Sidebar from '@/components/sidebar';
import type { InterviewPrep, VisaCase } from '@/lib/db';

export default function InterviewPrepPage() {
  const { id } = useParams<{ id: string }>();
  const [prep, setPrep] = useState<InterviewPrep | null>(null);
  const [caseData, setCaseData] = useState<VisaCase | null>(null);
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch(`/api/interview-prep?case_id=${id}`);
    const { preps } = await res.json();
    if (preps.length) setPrep(preps[preps.length - 1]);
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
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function regenerate() {
    if (!caseData) return;
    setBusy(true);
    try {
      const res = await fetch('/api/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ case_id: id, country: caseData.country, visa_type: caseData.visa_type })
      });
      const { prep } = await res.json();
      setPrep(prep);
      setRevealed(new Set());
    } finally {
      setBusy(false);
    }
  }

  function toggleCard(i: number) {
    if (!practice) return;
    const next = new Set(revealed);
    if (next.has(i)) next.delete(i); else next.add(i);
    setRevealed(next);
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <div className="m-stripe w-32 mb-4" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold uppercase tracking-widest text-white">Interview Prep</h1>
            <p className="text-xs text-muted uppercase tracking-wider mt-1">{caseData ? `${caseData.country} · ${caseData.visa_type}` : 'Loading…'}</p>
          </div>
          <Link href={`/cases/${id}`} className="text-xs uppercase tracking-widest text-muted hover:text-white">← Back to Case</Link>
        </div>

        <div className="flex gap-3 mb-6">
          <button onClick={regenerate} disabled={busy}
            className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-5 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 rounded-none">
            {busy ? 'Generating…' : prep ? 'Regenerate' : 'Generate Q&A'}
          </button>
          {prep && (
            <button onClick={() => { setPractice(p => !p); setRevealed(new Set()); }}
              className={`px-5 py-2 text-[10px] font-bold uppercase tracking-widest border ${practice ? 'bg-m-red text-white border-m-red' : 'border-hairline text-white hover:bg-surface-soft'} rounded-none`}>
              {practice ? 'Practice ON' : 'Practice Mode'}
            </button>
          )}
        </div>

        {!prep && <div className="border border-hairline bg-surface-card p-10 text-center rounded-none"><p className="text-xs uppercase tracking-widest text-muted">Click Generate Q&A to start</p></div>}

        {prep && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prep.questions.map((qa, i) => (
              <div
                key={i}
                onClick={() => toggleCard(i)}
                onKeyDown={e => { if (practice && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleCard(i); } }}
                role={practice ? 'button' : undefined}
                tabIndex={practice ? 0 : -1}
                aria-pressed={practice ? revealed.has(i) : undefined}
                aria-label={practice ? `Question ${i + 1}: ${revealed.has(i) ? 'hide' : 'reveal'} answer` : undefined}
                className={`border-l-4 ${i % 3 === 0 ? 'border-m-blue-light' : i % 3 === 1 ? 'border-m-blue-dark' : 'border-m-red'} bg-surface-card p-5 ${practice ? 'cursor-pointer hover:bg-canvas focus-ring-bmw' : ''} transition-colors rounded-none`}
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-muted mb-2">Q{(i + 1).toString().padStart(2, '0')}</div>
                <p className="text-sm text-white font-semibold mb-3">{qa.q}</p>
                {(!practice || revealed.has(i)) ? (
                  <div className="border-t border-hairline pt-3">
                    <div className="text-[10px] uppercase tracking-widest text-muted mb-1">Suggested Answer</div>
                    <p className="text-xs text-white leading-relaxed">{qa.suggested_answer}</p>
                  </div>
                ) : (
                  <div className="border-t border-hairline pt-3 text-[10px] uppercase tracking-widest text-muted">Click to reveal answer</div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
