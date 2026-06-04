'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Sidebar from '@/components/sidebar';
import type { CoverLetter, VisaCase } from '@/lib/db';

const TYPES: { id: 'tourist' | 'business' | 'invitation'; label: string; color: string }[] = [
  { id: 'tourist', label: 'Tourist', color: 'bg-m-blue-light' },
  { id: 'business', label: 'Business', color: 'bg-m-blue-dark' },
  { id: 'invitation', label: 'Invitation', color: 'bg-m-red' }
];

export default function CoverLetterPage() {
  const { id } = useParams<{ id: string }>();
  const [letters, setLetters] = useState<CoverLetter[]>([]);
  const [active, setActive] = useState<CoverLetter | null>(null);
  const [type, setType] = useState<'tourist' | 'business' | 'invitation'>('tourist');
  const [busy, setBusy] = useState(false);
  const [caseData, setCaseData] = useState<VisaCase | null>(null);
  const [edited, setEdited] = useState('');

  async function refresh() {
    const res = await fetch(`/api/cover-letter?case_id=${id}`);
    const { letters } = await res.json();
    setLetters(letters);
    if (letters.length && !active) { setActive(letters[0]); setEdited(letters[0].body_md); }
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

  async function generate() {
    setBusy(true);
    try {
      const res = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ case_id: id, type })
      });
      const { letter } = await res.json();
      setActive(letter);
      setEdited(letter.body_md);
      refresh();
    } finally {
      setBusy(false);
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(edited);
    alert('Copied to clipboard');
  }

  function downloadTxt() {
    const blob = new Blob([edited], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cover-letter-${type}-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <div className="m-stripe w-32 mb-4" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold uppercase tracking-widest text-white">Cover Letter Generator</h1>
            <p className="text-xs text-muted uppercase tracking-wider mt-1">{caseData ? `${caseData.country} · ${caseData.visa_type}` : 'Loading…'}</p>
          </div>
          <Link href={`/cases/${id}`} className="text-xs uppercase tracking-widest text-muted hover:text-white">← Back to Case</Link>
        </div>

        <div className="border border-hairline bg-surface-card p-5 mb-6 rounded-none">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Letter Type</h3>
          <div className="flex gap-0">
            {TYPES.map(t => (
              <button key={t.id} onClick={() => setType(t.id)}
                className={`flex-1 text-[10px] font-bold uppercase tracking-widest px-4 py-3 border rounded-none ${type === t.id ? `${t.color} text-white border-white` : 'border-hairline text-muted hover:text-white'}`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-3">
            <button onClick={generate} disabled={busy}
              className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-5 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 rounded-none">
              {busy ? 'Generating…' : 'Generate'}
            </button>
          </div>
        </div>

        {active && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-hairline bg-surface-card p-5 rounded-none">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-white">Markdown Source</h3>
                <span className="text-[10px] font-mono text-muted">{new Date(active.generated_at).toLocaleString()}</span>
              </div>
              <textarea value={edited} onChange={e => setEdited(e.target.value)} rows={28}
                className="w-full bg-canvas border border-hairline p-3 text-white text-xs font-mono leading-relaxed rounded-none" />
              <div className="flex gap-3 mt-3">
                <button onClick={copyToClipboard} className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-none">Copy</button>
                <button onClick={downloadTxt} className="border border-hairline px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-surface-soft rounded-none">Download .txt</button>
              </div>
            </div>
            <div className="border border-hairline bg-white text-black p-8 text-sm leading-relaxed whitespace-pre-wrap font-mono rounded-none">
              {edited}
            </div>
          </div>
        )}

        {letters.length > 0 && (
          <div className="mt-6 border border-hairline bg-surface-card p-5 rounded-none">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white mb-3">Previous Letters ({letters.length})</h3>
            <ul className="space-y-1">
              {letters.map(l => (
                <li key={l.id}>
                  <button onClick={() => { setActive(l); setEdited(l.body_md); setType(l.type); }}
                    className={`w-full text-left text-xs uppercase tracking-wider px-3 py-2 border-l-2 ${active?.id === l.id ? 'border-white bg-canvas text-white' : 'border-transparent text-muted hover:text-white'} rounded-none`}>
                    <span className="font-bold">{l.type}</span> · <span className="font-mono normal-case">{new Date(l.generated_at).toLocaleString()}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
