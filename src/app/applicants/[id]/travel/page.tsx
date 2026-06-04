'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Sidebar from '@/components/sidebar';
import TravelRecordForm from '@/components/travel-record-form';
import type { TravelRecord, Applicant } from '@/lib/db';

export default function TravelHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const [records, setRecords] = useState<TravelRecord[]>([]);
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TravelRecord | undefined>(undefined);
  // Two-click delete confirm — id of the record currently armed for delete, cleared on timeout/escape.
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch(`/api/applicants/${id}/travel`);
    const { records } = await res.json();
    setRecords(records);
  }

  useEffect(() => {
    if (!id) return;
    fetch('/api/applicants')
      .then(r => r.json())
      .then(({ applicants }) => {
        const list = (applicants || []) as Applicant[];
        setApplicant(list.find(a => a.id === id) || null);
      })
      .catch(() => setApplicant(null));
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function removeRecord(rid: string) {
    // First click arms; second click within the timeout actually deletes.
    if (confirmId !== rid) {
      setConfirmId(rid);
      setTimeout(() => setConfirmId(curr => (curr === rid ? null : curr)), 3000);
      return;
    }
    setConfirmId(null);
    await fetch(`/api/applicants/${id}/travel?record_id=${rid}`, { method: 'DELETE' });
    refresh();
  }

  function statusClass(s: TravelRecord['status']) {
    switch (s) {
      case 'Completed': return 'bg-emerald-700 text-white';
      case 'Active': return 'bg-m-blue-light text-white';
      case 'Rejected': return 'bg-m-red text-white';
      case 'Overstay': return 'bg-amber-600 text-white';
    }
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl">
        <div className="m-stripe w-32 mb-4" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold uppercase tracking-widest text-white">Travel History</h1>
            <p className="text-xs text-muted uppercase tracking-wider mt-1">
              {applicant ? `${applicant.name} · ${applicant.nationality}` : 'Loading applicant…'}
            </p>
          </div>
          <div className="flex gap-3">
            <Link href={`/applicants`} className="text-xs uppercase tracking-widest text-muted hover:text-white">← Applicants</Link>
            <button onClick={() => { setEditing(undefined); setShowForm(s => !s); }}
              className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-none">
              {showForm ? 'Cancel' : '+ Add Record'}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="mb-6">
            <TravelRecordForm
              applicantId={id!}
              initial={editing}
              onSaved={() => { setShowForm(false); setEditing(undefined); refresh(); }}
              onCancel={() => { setShowForm(false); setEditing(undefined); }}
            />
          </div>
        )}

        <div className="border border-hairline bg-surface-card overflow-hidden rounded-none">
          <table className="w-full">
            <thead className="bg-canvas border-b border-hairline">
              <tr>
                {['Country', 'Visa Type', 'Entry', 'Exit', 'Status', 'Reason', 'Actions'].map(h => (
                  <th key={h} className="text-left text-[10px] font-bold uppercase tracking-widest text-muted px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-xs text-muted uppercase tracking-widest">No travel records yet</td></tr>
              )}
              {records.map(r => (
                <tr key={r.id} className="border-b border-hairline hover:bg-surface-soft transition-colors">
                  <td className="px-4 py-3 text-sm text-white">{r.country}</td>
                  <td className="px-4 py-3 text-xs text-muted uppercase">{r.visa_type}</td>
                  <td className="px-4 py-3 text-xs font-mono text-white">{r.entry_date}</td>
                  <td className="px-4 py-3 text-xs font-mono text-white">{r.exit_date}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block text-[9px] font-bold uppercase tracking-widest px-2 py-1 ${statusClass(r.status)} rounded-none`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{r.rejection_reason || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(r); setShowForm(true); }} className="text-[10px] uppercase tracking-widest text-m-blue-light hover:text-white mr-3 focus-ring-bmw rounded-none px-1">Edit</button>
                    <button
                      onClick={() => removeRecord(r.id)}
                      className={`text-[10px] uppercase tracking-widest focus-ring-bmw rounded-none px-1 ${confirmId === r.id ? 'bg-m-red text-white px-2 py-0.5 font-bold' : 'text-m-red hover:text-white'}`}
                    >
                      {confirmId === r.id ? 'Click again to confirm' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
