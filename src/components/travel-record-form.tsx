'use client';

import React, { useState } from 'react';
import type { TravelRecord } from '@/lib/db';

interface Props {
  applicantId: string;
  initial?: TravelRecord;
  onSaved: () => void;
  onCancel: () => void;
}

export default function TravelRecordForm({ applicantId, initial, onSaved, onCancel }: Props) {
  const [country, setCountry] = useState(initial?.country || '');
  const [visaType, setVisaType] = useState(initial?.visa_type || 'Tourist');
  const [entryDate, setEntryDate] = useState(initial?.entry_date || '');
  const [exitDate, setExitDate] = useState(initial?.exit_date || '');
  const [status, setStatus] = useState<TravelRecord['status']>(initial?.status || 'Completed');
  const [rejectionReason, setRejectionReason] = useState(initial?.rejection_reason || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const url = `/api/applicants/${applicantId}/travel`;
      const payload = { country, visa_type: visaType, entry_date: entryDate, exit_date: exitDate, status, rejection_reason: rejectionReason || undefined, notes: notes || undefined };
      const res = initial
        ? await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: initial.id, ...payload }) })
        : await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || 'Save failed');
      }
      onSaved();
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="border border-hairline bg-surface-card p-5 space-y-3 rounded-none">
      <h3 className="text-xs font-bold uppercase tracking-widest text-white">{initial ? 'Edit Travel Record' : 'Add Travel Record'}</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-[10px] uppercase tracking-widest text-muted">
          Country
          <input value={country} onChange={e => setCountry(e.target.value)} required
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
        </label>
        <label className="text-[10px] uppercase tracking-widest text-muted">
          Visa Type
          <input value={visaType} onChange={e => setVisaType(e.target.value)} required
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
        </label>
        <label className="text-[10px] uppercase tracking-widest text-muted">
          Entry Date
          <input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)} required
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
        </label>
        <label className="text-[10px] uppercase tracking-widest text-muted">
          Exit Date
          <input type="date" value={exitDate} onChange={e => setExitDate(e.target.value)} required
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
        </label>
        <label className="text-[10px] uppercase tracking-widest text-muted">
          Status
          <select value={status} onChange={e => setStatus(e.target.value as TravelRecord['status'])}
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs uppercase tracking-wider rounded-none">
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
            <option value="Overstay">Overstay</option>
          </select>
        </label>
        {status === 'Rejected' && (
          <label className="text-[10px] uppercase tracking-widest text-muted col-span-2">
            Rejection Reason
            <input value={rejectionReason} onChange={e => setRejectionReason(e.target.value)}
              className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
          </label>
        )}
        <label className="text-[10px] uppercase tracking-widest text-muted col-span-2">
          Notes
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none" />
        </label>
      </div>
      {err && <p className="text-xs text-m-red uppercase tracking-wider">{err}</p>}
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={busy} className="m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 rounded-none">
          {busy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className="border border-hairline px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-muted hover:text-white rounded-none">
          Cancel
        </button>
      </div>
    </form>
  );
}
