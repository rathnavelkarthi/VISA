'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/sidebar';
import { useToast } from '@/components/toast';
import { WHATSAPP_TEMPLATES, renderTemplate } from '@/lib/whatsapp-templates';
import type { WhatsappMessage, VisaCase, Applicant } from '@/lib/db';

export default function MessagesPage() {
  const [messages, setMessages] = useState<WhatsappMessage[]>([]);
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [selectedTpl, setSelectedTpl] = useState(WHATSAPP_TEMPLATES[0]);
  const [selectedCase, setSelectedCase] = useState('');
  const [preview, setPreview] = useState('');
  const toast = useToast();

  async function refresh() {
    const res = await fetch('/api/messages');
    const { messages } = await res.json();
    setMessages(messages);
  }

  useEffect(() => {
    refresh();
    fetch('/api/cases').then(r => r.json()).then(({ cases }) => setCases(cases || [])).catch(() => setCases([]));
    fetch('/api/applicants').then(r => r.json()).then(({ applicants }) => setApplicants(applicants || [])).catch(() => setApplicants([]));
  }, []);

  useEffect(() => {
    if (!selectedCase) {
      setPreview('');
      return;
    }
    const c = cases.find(x => x.id === selectedCase);
    if (!c) return;
    const a = applicants.find(p => p.id === c.applicant_id);
    if (!a) return;

    const slug = a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setPreview(renderTemplate(selectedTpl, {
      applicant_name: a.name,
      portal_link: `/portal/${slug}`,
      missing_docs: 'Passport, Bank Statement, ITR',
      appointment_date: '12 Jun 2026, 10:00',
      appointment_type: 'VFS'
    }));
  }, [selectedTpl, selectedCase, cases, applicants]);

  const getCaseName = (caseId: string) => {
    const c = cases.find(x => x.id === caseId);
    if (!c) return 'Unknown Case';
    const a = applicants.find(p => p.id === c.applicant_id);
    return a ? a.name : 'Unknown Applicant';
  };

  async function sendSimulated() {
    if (!selectedCase || !preview) return;
    const c = cases.find(x => x.id === selectedCase)!;
    const a = applicants.find(p => p.id === c.applicant_id)!;
    await fetch('/api/messages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_id: selectedCase, applicant_phone: a.phone, template_id: selectedTpl.id, body: preview })
    });
    toast.push('Simulated message saved');
    refresh();

    const cleanPhone = a.phone.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(preview)}`;
    window.open(whatsappUrl, '_blank');
  }

  async function generateAll() {
    const res = await fetch('/api/messages/reminders', { method: 'POST' });
    const { generated } = await res.json();
    toast.push(`Generated ${generated} simulated reminders`);
    refresh();
  }

  /*
   * Split-pane macrostructure — breaks the m-stripe → H1 → toolbar pattern.
   *   Left rail (260px): persistent template library (selection-aware).
   *   Right pane (flex):  composer on top, message log under it constrained to max-w-4xl
   *                       so >1600px viewports keep the log readable.
   */
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 flex min-h-screen">
        {/* Left rail */}
        <aside className="w-[260px] border-r border-hairline bg-surface-card flex flex-col">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white">Templates</h2>
            <span className="text-[11px] text-muted font-mono">{WHATSAPP_TEMPLATES.length}</span>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {WHATSAPP_TEMPLATES.map(t => (
              <li key={t.id}>
                <button
                  onClick={() => setSelectedTpl(t)}
                  className={`w-full text-left text-xs px-5 py-3 border-l-2 transition-colors focus-ring-bmw rounded-none ${selectedTpl.id === t.id ? 'border-m-red bg-canvas text-white' : 'border-transparent text-muted hover:text-white hover:bg-canvas/50'}`}
                >
                  <div className="font-mono uppercase tracking-wider">{t.name}</div>
                  <div className="text-[10px] text-muted normal-case mt-0.5 truncate">{t.id}</div>
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={generateAll}
            className="rounded-none border-t border-hairline px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-m-red transition-colors focus-ring-bmw"
          >
            Generate Pending Reminders
          </button>
        </aside>

        {/* Right pane — flow column with width-discipline on inner blocks */}
        <section className="flex-1 px-8 py-6 overflow-x-hidden">
          {/* Composer */}
          <div className="max-w-3xl">
            <div className="flex items-baseline justify-between mb-2">
              <h1 className="text-xs font-bold uppercase tracking-widest text-white">{selectedTpl.name}</h1>
              <span className="text-[11px] text-muted font-mono">Simulated · no external delivery</span>
            </div>

            <label className="block mb-3">
              <span className="text-[11px] text-muted">Case</span>
              <select
                value={selectedCase}
                onChange={e => setSelectedCase(e.target.value)}
                className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw"
              >
                <option value="">— select —</option>
                {cases.map(c => {
                  const name = getCaseName(c.id);
                  return <option key={c.id} value={c.id}>{name} · {c.country} ({c.visa_type})</option>;
                })}
              </select>
            </label>

            <div className="border border-hairline border-l-4 border-l-m-blue-light bg-canvas p-4 min-h-[140px] text-sm text-white whitespace-pre-wrap mb-3 rounded-none font-mono">
              {preview || <span className="text-muted text-[11px] font-sans">Select a case to preview the rendered template.</span>}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={sendSimulated}
                disabled={!preview}
                className="rounded-none m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 focus-ring-bmw"
              >
                Send via WhatsApp
              </button>
              <span className="text-[11px] text-muted">Opens WhatsApp Web to send, and saves a log entry.</span>
            </div>
          </div>

          {/* Log — constrained to max-w-4xl so long bodies stay readable at >1600px */}
          <div className="max-w-4xl mt-10">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-white">Message Log</h2>
              <span className="text-[11px] text-muted font-mono">{messages.length} entries</span>
            </div>
            <div className="border border-hairline bg-surface-card overflow-hidden rounded-none">
              <table className="w-full table-fixed">
                <colgroup>
                  <col className="w-[140px]" />
                  <col className="w-[90px]" />
                  <col className="w-[120px]" />
                  <col className="w-[110px]" />
                  <col />
                  <col className="w-[50px]" />
                </colgroup>
                <thead className="bg-canvas border-b border-hairline">
                  <tr>{['Sent', 'Case', 'Phone', 'Template', 'Body', ''].map(h => (
                    <th key={h} className="text-left text-[11px] text-muted px-3 py-2 font-normal">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {messages.length === 0 && (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-[11px] text-muted">No messages sent yet.</td></tr>
                  )}
                  {messages.map(m => (
                    <tr key={m.id} className="border-b border-hairline last:border-b-0">
                      <td className="px-3 py-3 text-xs font-mono text-muted">{new Date(m.sent_at).toLocaleString()}</td>
                      <td className="px-3 py-3 text-xs font-mono text-white truncate">{getCaseName(m.case_id)}</td>
                      <td className="px-3 py-3 text-xs font-mono text-white truncate">{m.applicant_phone}</td>
                      <td className="px-3 py-3 text-[10px] font-mono text-m-blue-light truncate">{m.template_id}</td>
                      <td className="px-3 py-3 text-xs text-white truncate" title={m.body}>{m.body}</td>
                      <td className="px-3 py-3"><span className="text-[9px] font-bold tracking-widest bg-amber-600 text-white px-1.5 py-0.5 rounded-none font-mono">SIM</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {toast.node}
        </section>
      </main>
    </div>
  );
}
