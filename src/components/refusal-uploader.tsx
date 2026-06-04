'use client';

import React, { useState } from 'react';
import type { RefusalAnalysis } from '@/lib/db';

interface Props {
  caseId: string;
  applicantId: string;
  onAnalyzed: (analysis: RefusalAnalysis) => void;
}

export default function RefusalUploader({ caseId, applicantId, onAnalyzed }: Props) {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleFile(f: File) {
    setFileName(f.name);
    // Best-effort plain text extraction; falls back to filename if binary.
    try {
      const t = await f.text();
      if (t && t.length > 30) setText(t);
    } catch { /* ignore */ }
  }

  async function analyze() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch('/api/refusal-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ case_id: caseId, applicant_id: applicantId, file_url: fileName, raw_text: text })
      });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || 'Analysis failed');
      }
      const { analysis } = await res.json();
      onAnalyzed(analysis);
      setText('');
      setFileName('');
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-hairline bg-surface-card p-5 space-y-3 rounded-none">
      <h3 className="text-xs font-bold uppercase tracking-widest text-white">Upload Refusal Letter</h3>
      <label
        className="block border-2 border-dashed border-hairline bg-canvas py-8 text-center cursor-pointer hover:border-m-blue-light transition-colors rounded-none"
      >
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
        <p className="text-[10px] uppercase tracking-widest text-muted">
          {fileName ? `📄 ${fileName}` : 'Drop refusal letter or click to upload'}
        </p>
      </label>
      <label className="block text-[10px] uppercase tracking-widest text-muted">
        Or paste refusal text
        <textarea value={text} onChange={e => setText(e.target.value)} rows={5}
          className="mt-1 block w-full bg-canvas border border-hairline p-2 text-white text-xs font-mono rounded-none" />
      </label>
      {err && <p className="text-xs text-m-red uppercase tracking-wider">{err}</p>}
      <button onClick={analyze} disabled={busy || !text} className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 rounded-none">
        {busy ? 'Analyzing…' : 'Analyze Refusal'}
      </button>
    </div>
  );
}
