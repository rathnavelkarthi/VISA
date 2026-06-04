'use client';

import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/sidebar';
import { useToast } from '@/components/toast';

interface AgentRow {
  id: string;
  name: string;
  city: string;
  commission_rate: number;
  contact: string;
  created_at: string;
  total_referrals: number;
  total_commission: number;
  unpaid: number;
}

interface Referral {
  id: string;
  agent_id: string;
  applicant_id: string;
  case_id: string;
  commission_amount: number;
  paid: boolean;
  referred_at: string;
}

const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<{ referrals: Referral[]; totals: { count: number; total_commission: number; unpaid: number } } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Chennai');
  const [rate, setRate] = useState('0.10');
  const [contact, setContact] = useState('');
  const toast = useToast();

  async function refresh() {
    const res = await fetch('/api/agents');
    const { agents } = await res.json();
    setAgents(agents);
  }

  useEffect(() => { refresh(); }, []);

  async function loadDrawer(id: string) {
    if (open === id) { setOpen(null); setDrawer(null); return; }
    const res = await fetch(`/api/agents/${id}/referrals`);
    const data = await res.json();
    setDrawer(data);
    setOpen(id);
  }

  async function addAgent(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/agents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, city, commission_rate: parseFloat(rate), contact })
    });
    setName(''); setContact(''); setShowForm(false);
    toast.push(`Agent ${name || ''} saved`.trim());
    refresh();
  }

  // Network-wide totals computed inline — visible above the table.
  const totals = agents.reduce((acc, a) => ({
    referrals: acc.referrals + a.total_referrals,
    commission: acc.commission + a.total_commission,
    unpaid: acc.unpaid + a.unpaid
  }), { referrals: 0, commission: 0, unpaid: 0 });

  /*
   * Table-first macrostructure. The dataset IS the page — no big H1 or m-stripe.
   * Header reduces to a thin metric strip + inline action.
   */
  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar />
      <main className="flex-1 p-6">
        {/* Thin metric strip — uses font-display sized down so it doesn't fight the table. */}
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-4">
          <div className="flex items-baseline gap-8">
            <div>
              <div className="text-[11px] text-muted">Agents</div>
              <div className="text-2xl font-display font-bold text-white leading-none">{agents.length}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted">Referrals</div>
              <div className="text-2xl font-display font-bold text-white leading-none">{totals.referrals}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted">Total Commission</div>
              <div className="text-2xl font-display font-bold text-m-blue-light leading-none">{inr(totals.commission)}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted">Unpaid</div>
              <div className="text-2xl font-display font-bold text-m-red leading-none">{inr(totals.unpaid)}</div>
            </div>
          </div>
          <button
            onClick={() => setShowForm(s => !s)}
            className="rounded-none m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw"
          >
            {showForm ? 'Cancel' : '+ Add Agent'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={addAgent}
            className="rounded-none border border-hairline border-l-4 border-l-m-blue-light bg-surface-card p-5 mb-6 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">Name</span>
              <input value={name} onChange={e => setName(e.target.value)} required
                className="bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none focus-ring-bmw" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">City</span>
              <select value={city} onChange={e => setCity(e.target.value)}
                className="bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw">
                <option>Chennai</option><option>Bangalore</option><option>Hyderabad</option><option>Delhi</option><option>Mumbai</option><option>Kolkata</option><option>Pune</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">Commission Rate (0–1)</span>
              <input type="number" min="0" max="1" step="0.01" value={rate} onChange={e => setRate(e.target.value)}
                className="bg-canvas border border-hairline px-2 py-1.5 text-white text-xs font-mono rounded-none focus-ring-bmw" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">Contact</span>
              <input value={contact} onChange={e => setContact(e.target.value)} required
                className="bg-canvas border border-hairline px-2 py-1.5 text-white text-xs rounded-none focus-ring-bmw" />
            </label>
            <button type="submit"
              className="rounded-none md:col-span-4 m-btn bg-white text-black hover:bg-m-blue-light hover:text-white px-5 py-2 text-[10px] font-bold uppercase tracking-widest focus-ring-bmw">
              Save Agent
            </button>
          </form>
        )}

        <div className="rounded-none border border-hairline bg-surface-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-canvas border-b border-hairline">
              <tr>
                {['Name', 'City', 'Rate', 'Referrals', 'Total Commission', 'Unpaid', ''].map(h => (
                  <th key={h} className="text-left text-[11px] text-muted px-4 py-3 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {agents.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-[11px] text-muted">No agents yet — click + Add Agent to begin.</td></tr>
              )}
              {agents.map(a => (
                <React.Fragment key={a.id}>
                  <tr className="border-b border-hairline hover:bg-surface-soft">
                    <td className="px-4 py-3 text-sm text-white">{a.name}</td>
                    <td className="px-4 py-3 text-xs text-muted font-mono">{a.city}</td>
                    <td className="px-4 py-3 text-xs font-mono text-white">{(a.commission_rate * 100).toFixed(0)}%</td>
                    <td className="px-4 py-3 text-xs font-mono text-white">{a.total_referrals}</td>
                    <td className="px-4 py-3 text-xs font-mono text-m-blue-light">{inr(a.total_commission)}</td>
                    <td className="px-4 py-3 text-xs font-mono text-m-red">{inr(a.unpaid)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => loadDrawer(a.id)}
                        className="text-[11px] uppercase tracking-widest text-m-blue-light hover:text-white focus-ring-bmw rounded-none px-1">
                        {open === a.id ? 'Hide' : 'Details'}
                      </button>
                    </td>
                  </tr>
                  {open === a.id && drawer && (
                    <tr><td colSpan={7} className="bg-canvas px-6 py-4 border-b border-hairline">
                      <div className="text-[11px] text-muted mb-2">Referrals ({drawer.totals.count}) · {a.contact}</div>
                      <table className="w-full">
                        <thead><tr>{['Referral ID', 'Case', 'Commission', 'Status', 'Date'].map(h => (
                          <th key={h} className="text-left text-[11px] text-muted py-1 font-normal">{h}</th>
                        ))}</tr></thead>
                        <tbody>
                          {drawer.referrals.map(r => (
                            <tr key={r.id} className="border-t border-hairline">
                              <td className="py-2 text-xs font-mono text-muted">{r.id}</td>
                              <td className="py-2 text-xs font-mono text-white">{r.case_id}</td>
                              <td className="py-2 text-xs font-mono text-m-blue-light">{inr(r.commission_amount)}</td>
                              <td className="py-2 text-[10px] tracking-widest font-mono">
                                <span className={`px-2 py-0.5 ${r.paid ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'} rounded-none`}>
                                  {r.paid ? 'P · PAID' : 'U · UNPAID'}
                                </span>
                              </td>
                              <td className="py-2 text-xs font-mono text-muted">{new Date(r.referred_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td></tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {toast.node}
      </main>
    </div>
  );
}
