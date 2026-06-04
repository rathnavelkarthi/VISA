'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/sidebar';
import { useToast } from '@/components/toast';
import type { Appointment, VisaCase } from '@/lib/db';

/**
 * Calendar palette role contract (see /docs/design-tokens):
 *   m-blue-light  = informational  (VFS — admin appointment)
 *   m-blue-dark   = action         (Interview — decisive event)
 *   m-red         = warning/danger (Biometrics — biometric capture is fingerprint/iris, treat as alert)
 */
const TYPE_COLOR: Record<Appointment['type'], string> = {
  vfs: 'bg-m-blue-light text-white',
  biometrics: 'bg-m-red text-white',
  interview: 'bg-m-blue-dark text-white'
};

function ymKey(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [picker, setPicker] = useState<{ date: string } | null>(null);
  const [detail, setDetail] = useState<Appointment | null>(null);
  const [form, setForm] = useState({ case_id: '', type: 'vfs' as Appointment['type'], time: '10:00', location: '', notes: '' });
  const toast = useToast();

  async function load() {
    setLoading(true);
    const m = ymKey(cursor);
    try {
      const res = await fetch(`/api/calendar/${m}`);
      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }
      const data = await res.json();
      setAppts(data.appointments || []);
    } catch (err) {
      console.error('Failed to load appointments:', err);
      toast.push('Failed to load calendar appointments');
      setAppts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    fetch('/api/cases').then(r => r.json()).then(({ cases }) => setCases(cases || [])).catch(() => setCases([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  // ESC closes any open modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPicker(null); setDetail(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const monthLabel = cursor.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const firstDow = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDow }, () => null as number | null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  function dayKey(day: number) {
    return `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function apptsForDay(day: number) {
    const key = dayKey(day);
    return appts.filter(a => a.scheduled_at.startsWith(key));
  }

  function openPicker(day: number) { setPicker({ date: dayKey(day) }); }

  async function submitAppt(e: React.FormEvent) {
    e.preventDefault();
    if (!picker) return;
    const scheduled_at = new Date(`${picker.date}T${form.time}:00`).toISOString();
    await fetch('/api/calendar', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_id: form.case_id, type: form.type, scheduled_at, location: form.location, notes: form.notes })
    });
    setPicker(null);
    setForm({ case_id: '', type: 'vfs', time: '10:00', location: '', notes: '' });
    toast.push('Appointment saved');
    load();
  }

  async function updateStatus(id: string, status: Appointment['status']) {
    await fetch('/api/calendar', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    setDetail(null);
    toast.push(`Marked ${status}`);
    load();
  }

  async function generateReminders() {
    const res = await fetch('/api/messages/reminders', { method: 'POST' });
    const { generated } = await res.json();
    toast.push(`Generated ${generated} simulated reminders`);
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-6">
        {/*
          Grid-first macrostructure — Google Calendar discipline.
          No m-stripe + H1 + sub-header. Month nav floats above the grid as a thin toolbar.
        */}
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-baseline gap-4">
            <h1 className="text-xl font-display font-bold uppercase tracking-widest text-white">{monthLabel}</h1>
            <div className="flex gap-1">
              <button
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                aria-label="Previous month"
                className="rounded-none border border-hairline w-8 h-8 text-[12px] text-white hover:bg-surface-soft focus-ring-bmw"
              >←</button>
              <button
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                aria-label="Next month"
                className="rounded-none border border-hairline w-8 h-8 text-[12px] text-white hover:bg-surface-soft focus-ring-bmw"
              >→</button>
              <button
                onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}
                className="rounded-none border border-hairline px-3 h-8 text-[11px] text-white hover:bg-surface-soft focus-ring-bmw font-mono"
              >Today</button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {(['vfs', 'biometrics', 'interview'] as const).map(t => (
              <div key={t} className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 ${TYPE_COLOR[t]} rounded-none`} />
                <span className="text-[11px] text-muted font-mono">{t}</span>
              </div>
            ))}
            <button
              onClick={generateReminders}
              className="rounded-none m-btn bg-white text-black hover:bg-m-red hover:text-white px-4 h-8 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw"
            >
              Generate Reminders
            </button>
          </div>
        </div>

        {/* Calendar grid — the page's hero. */}
        <div className="rounded-none border border-hairline bg-surface-card">
          <div className="grid grid-cols-7 border-b border-hairline bg-canvas">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="px-3 py-2 text-[11px] text-muted text-center border-r border-hairline last:border-r-0 font-mono">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 relative">
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-canvas/60 pointer-events-none">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted font-mono">Loading…</span>
              </div>
            )}
            {cells.map((day, i) => {
              const key = day ? dayKey(day) : null;
              const isToday = key === todayKey;
              return (
                <div
                  key={i}
                  className={`min-h-[120px] border-r border-b border-hairline last:border-r-0 p-2 hover:bg-canvas transition-colors ${day ? 'cursor-pointer focus-ring-bmw' : 'bg-canvas/30'} ${isToday ? 'bg-canvas border-l-2 border-l-m-red' : ''}`}
                  onClick={() => day && openPicker(day)}
                  onKeyDown={e => { if (day && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPicker(day); } }}
                  role={day ? 'button' : undefined}
                  tabIndex={day ? 0 : -1}
                  aria-label={day ? `${dayKey(day)} — ${apptsForDay(day).length} appointments` : undefined}
                >
                  {day && (
                    <>
                      <div className={`text-[11px] font-mono mb-1 ${isToday ? 'text-m-red font-bold' : 'text-muted'}`}>{day}</div>
                      <div className="space-y-1">
                        {apptsForDay(day).map(a => (
                          <button
                            key={a.id}
                            onClick={(e) => { e.stopPropagation(); setDetail(a); }}
                            title={`${a.type.toUpperCase()} · ${new Date(a.scheduled_at).toLocaleString()} · ${a.location}`}
                            className={`block w-full text-left text-[9px] uppercase tracking-widest px-2 py-1 ${TYPE_COLOR[a.type]} ${a.status === 'missed' ? 'opacity-50 line-through' : ''} rounded-none font-mono truncate focus-ring-bmw`}
                          >
                            {a.type} · {new Date(a.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Modal — bg-black/85 + m-red outline so it separates from the #000 canvas. */}
        {picker && (
          <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-40 backdrop-blur-sm" onClick={() => setPicker(null)}>
            <form
              onClick={e => e.stopPropagation()}
              onSubmit={submitAppt}
              className="rounded-none border border-hairline outline outline-1 outline-m-red bg-surface-card p-6 w-full max-w-md space-y-3"
              role="dialog"
              aria-label="Add appointment"
            >
              <h3 className="text-xs font-bold uppercase tracking-widest text-white">Add Appointment · <span className="font-mono normal-case">{picker.date}</span></h3>
              <label className="block">
                <span className="text-[11px] text-muted">Case</span>
                <select value={form.case_id} onChange={e => setForm(f => ({ ...f, case_id: e.target.value }))} required className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw">
                  <option value="">— select —</option>
                  {cases.map(c => <option key={c.id} value={c.id}>{c.id} · {c.country} · {c.visa_type}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] text-muted">Type</span>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Appointment['type'] }))} className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw">
                    <option value="vfs">VFS</option><option value="biometrics">Biometrics</option><option value="interview">Interview</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] text-muted">Time</span>
                  <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw" />
                </label>
              </div>
              <label className="block">
                <span className="text-[11px] text-muted">Location</span>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} required className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none focus-ring-bmw" />
              </label>
              <label className="block">
                <span className="text-[11px] text-muted">Notes</span>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} className="mt-1 block w-full bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none focus-ring-bmw" />
              </label>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="rounded-none m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw">Save</button>
                <button type="button" onClick={() => setPicker(null)} className="rounded-none border border-hairline px-4 py-2 text-[10px] uppercase tracking-widest text-muted focus-ring-bmw">Cancel</button>
              </div>
            </form>
          </div>
        )}

        {/* Detail modal — same backdrop discipline. */}
        {detail && (
          <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-40 backdrop-blur-sm" onClick={() => setDetail(null)}>
            <div
              onClick={e => e.stopPropagation()}
              className="rounded-none border border-hairline outline outline-1 outline-m-red bg-surface-card p-6 w-full max-w-md space-y-3"
              role="dialog"
              aria-label={`${detail.type} appointment details`}
            >
              <h3 className="text-xs font-bold uppercase tracking-widest text-white">{detail.type.toUpperCase()} Appointment</h3>
              <dl className="text-xs space-y-2 text-white">
                <div><dt className="text-[11px] text-muted">When</dt><dd className="font-mono">{new Date(detail.scheduled_at).toLocaleString()}</dd></div>
                <div><dt className="text-[11px] text-muted">Where</dt><dd>{detail.location}</dd></div>
                <div><dt className="text-[11px] text-muted">Case</dt><dd className="font-mono">{detail.case_id}</dd></div>
                {detail.notes && <div><dt className="text-[11px] text-muted">Notes</dt><dd>{detail.notes}</dd></div>}
                <div><dt className="text-[11px] text-muted">Status</dt><dd className="uppercase tracking-widest font-mono">{detail.status}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-2 pt-2">
                <button onClick={() => updateStatus(detail.id, 'attended')} className="rounded-none m-btn bg-emerald-700 text-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw">Mark Attended</button>
                <button onClick={() => updateStatus(detail.id, 'missed')} className="rounded-none bg-m-red text-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw">Mark Missed</button>
                <button onClick={() => setDetail(null)} className="rounded-none border border-hairline px-3 py-2 text-[10px] uppercase tracking-widest text-muted focus-ring-bmw">Close</button>
              </div>
            </div>
          </div>
        )}

        {toast.node}
      </main>
    </div>
  );
}
