'use client';

import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '@/components/sidebar';
import type { Applicant, VisaCase } from '@/lib/db';
import {
  UserPlus, Search, Smartphone, Mail, FileText, Link2,
  Copy, CheckCheck, ChevronRight, Globe, Briefcase, Users,
  ArrowRight, X, Check, ExternalLink, RefreshCw,
} from 'lucide-react';

// ─── Visa config ─────────────────────────────────────────────────────────────

const VISA_TYPES = ['Tourist', 'Business', 'Sponsored'] as const;

const COUNTRY_GROUPS: Record<string, string[]> = {
  'Schengen (Europe)': [
    'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Switzerland',
    'Belgium', 'Austria', 'Portugal', 'Greece', 'Sweden', 'Denmark',
    'Norway', 'Finland', 'Czech Republic', 'Poland',
  ],
  'UK & Ireland': ['United Kingdom', 'Ireland'],
  'Asia Pacific': [
    'Australia', 'Japan', 'Singapore', 'Thailand', 'Malaysia',
    'South Korea', 'New Zealand', 'Vietnam', 'Indonesia',
  ],
  'North America': ['USA', 'Canada', 'Mexico'],
  'Middle East': ['UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Kuwait', 'Oman'],
  'Other': ['China', 'Russia', 'South Africa', 'Brazil', 'Turkey'],
};

// ─── Step type ────────────────────────────────────────────────────────────────

type Step = 'applicant' | 'visa' | 'done';

interface CreatedResult {
  applicant: Applicant;
  visaCase: VisaCase;
  portalUrl: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function filterApplicantCases(all: VisaCase[], applicantId: string): VisaCase[] {
  return all.filter((c) => c.applicant_id === applicantId);
}

function portalUrl(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (typeof window === 'undefined') return `/portal/${slug}`;
  return `${window.location.origin}/portal/${slug}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ApplicantsPage() {
  const [role, setRole] = useState('visa_officer');
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [allCases, setAllCases] = useState<VisaCase[]>([]);
  const reloadAll = async () => {
    const [a, c] = await Promise.all([
      fetch('/api/applicants').then(r => r.json()).catch(() => ({ applicants: [] })),
      fetch('/api/cases').then(r => r.json()).catch(() => ({ cases: [] }))
    ]);
    setApplicants((a.applicants || []) as Applicant[]);
    setAllCases((c.cases || []) as VisaCase[]);
  };
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState<Step>('applicant');
  const [copied, setCopied] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedResult | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Step 1 — Applicant fields
  const [name, setName] = useState('');
  const [passport, setPassport] = useState('');
  const [dob, setDob] = useState('');
  const [nationality, setNationality] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Step 2 — Visa fields
  const [visaType, setVisaType] = useState<typeof VISA_TYPES[number]>('Tourist');
  const [selectedGroup, setSelectedGroup] = useState('Schengen (Europe)');
  const [selectedCountry, setSelectedCountry] = useState('Germany');
  const [travelDate, setTravelDate] = useState('');

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('vcms_sim_role');
    if (saved) setRole(saved);
    reloadAll();
  }, []);

  // Close modal on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        handleClose();
      }
    };
    if (showModal) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showModal]);

  const handleRoleChange = (r: string) => {
    setRole(r);
    localStorage.setItem('vcms_sim_role', r);
  };

  const handleClose = () => {
    setShowModal(false);
    setStep('applicant');
    setResult(null);
    setName(''); setPassport(''); setDob(''); setNationality('');
    setPhone(''); setEmail(''); setAddress('');
    setVisaType('Tourist');
    setSelectedGroup('Schengen (Europe)');
    setSelectedCountry('Germany');
    setTravelDate('');
  };

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !passport || !dob || !nationality) return;
    setStep('visa');
  };

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    const appRes = await fetch('/api/applicants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, passport_number: passport, dob, nationality, phone, email, address })
    }).then(r => r.json());
    const newApplicant = appRes.applicant as Applicant | undefined;
    if (!newApplicant) return;

    const caseRes = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_id: newApplicant.id,
        country: selectedCountry,
        visa_type: visaType,
        assigned_user: null,
        travel_date: travelDate
      })
    }).then(r => r.json());
    const newCase = caseRes.case as VisaCase | undefined;
    if (!newCase) return;

    const url = portalUrl(newApplicant.name);
    setResult({ applicant: newApplicant, visaCase: newCase, portalUrl: url });
    setStep('done');
    reloadAll();
  };

  const copyLink = (url: string, key: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const filtered = applicants.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.passport_number.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      a.phone.includes(q)
    );
  });

  const statusColor = (s: VisaCase['status']) => {
    if (s === 'Approved') return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (s === 'Rejected') return 'text-m-red border-m-red/30 bg-m-red/10';
    if (s === 'Under Review' || s === 'Submitted') return 'text-m-blue-light border-m-blue-light/30 bg-m-blue-light/10';
    return 'text-muted border-hairline bg-surface-soft';
  };

  const inputCls = 'w-full bg-surface-soft border border-hairline px-3 py-2.5 text-xs text-white focus:outline-none focus:border-white font-mono';

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <div className="m-stripe w-full flex-shrink-0" />

        <div className="p-8 space-y-6 max-w-[1400px] w-full mx-auto">

          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-hairline pb-6">
            <div>
              <span className="label-machined text-[10px] text-m-blue-light tracking-widest block mb-1">TRAVELER DATABASE</span>
              <h1 className="text-3xl font-display font-bold text-white uppercase tracking-tight">Applicant Registry</h1>
              <p className="text-muted text-xs mt-1.5 font-light">Register applicants, assign visa type, and generate client upload links</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 border border-white text-xs font-bold uppercase tracking-widest text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
              style={{ borderRadius: '0px' }}
            >
              <UserPlus className="h-4 w-4" />
              New Applicant
            </button>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, passport, contact..."
              className="w-full bg-surface-card border border-hairline pl-10 pr-4 py-3 text-xs text-white placeholder-muted focus:outline-none focus:border-white"
              style={{ borderRadius: '0px' }}
            />
          </div>

          {/* Table */}
          <div className="bg-canvas border border-hairline">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-soft text-white text-[10px] font-bold uppercase tracking-wider border-b border-hairline">
                  <th className="py-3 px-5">Applicant</th>
                  <th className="py-3 px-5">Passport</th>
                  <th className="py-3 px-5">DOB / Nationality</th>
                  <th className="py-3 px-5">Contact</th>
                  <th className="py-3 px-5">Active Cases & Portal Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-muted text-xs uppercase tracking-widest font-light">
                      No applicants found. Click "New Applicant" to register one.
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => {
                    const cases = filterApplicantCases(allCases, a.id);
                    const isExpanded = expandedId === a.id;

                    return (
                      <React.Fragment key={a.id}>
                        <tr
                          onClick={() => setExpandedId(isExpanded ? null : a.id)}
                          className="hover:bg-surface-soft/50 transition-colors cursor-pointer"
                        >
                          {/* Name */}
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 bg-surface-card border border-hairline flex items-center justify-center font-bold text-xs text-white uppercase">
                                {a.name.charAt(0)}
                              </div>
                              <div>
                                <div className="text-white font-semibold text-sm uppercase tracking-wide">{a.name}</div>
                                <div className="text-muted text-[9px] font-mono">ID: {a.id.substring(0, 8).toUpperCase()}</div>
                              </div>
                              <ChevronRight className={`h-3.5 w-3.5 text-muted ml-auto transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                            </div>
                          </td>

                          {/* Passport */}
                          <td className="py-4 px-5 font-mono font-bold text-xs text-white uppercase">{a.passport_number}</td>

                          {/* DOB / Nationality */}
                          <td className="py-4 px-5">
                            <div className="text-[10px] font-mono text-body">{a.dob}</div>
                            <span className="inline-flex px-2 py-0.5 bg-surface-soft text-white text-[9px] uppercase font-bold border border-hairline mt-1">{a.nationality}</span>
                          </td>

                          {/* Contact */}
                          <td className="py-4 px-5">
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-1.5"><Smartphone className="h-3 w-3 text-muted" /><span className="font-mono text-body">{a.phone || '—'}</span></div>
                              <div className="flex items-center gap-1.5"><Mail className="h-3 w-3 text-muted" /><span className="text-muted">{a.email || '—'}</span></div>
                            </div>
                          </td>

                          {/* Cases summary */}
                          <td className="py-4 px-5">
                            {cases.length === 0 ? (
                              <span className="text-[9px] text-muted italic">No cases yet</span>
                            ) : (
                              <div className="flex items-center gap-2 flex-wrap">
                                {cases.slice(0, 2).map(c => (
                                  <span key={c.id} className={`text-[8.5px] font-bold px-1.5 py-0.5 border uppercase tracking-wider ${statusColor(c.status)}`}>
                                    {c.country} · {c.visa_type}
                                  </span>
                                ))}
                                {cases.length > 2 && <span className="text-[8.5px] text-muted">+{cases.length - 2} more</span>}
                              </div>
                            )}
                          </td>
                        </tr>

                        {/* Expanded: portal links + case details */}
                        {isExpanded && (
                          <tr className="bg-surface-soft/30">
                            <td colSpan={5} className="px-5 py-4">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-bold text-muted uppercase tracking-widest">
                                    Cases & Client Document Upload Links
                                  </span>
                                  <button
                                    onClick={e => { e.stopPropagation(); setName(a.name); setPassport(a.passport_number); setDob(a.dob); setNationality(a.nationality); setPhone(a.phone); setEmail(a.email); setAddress(a.address); setStep('visa'); setShowModal(true); }}
                                    className="text-[8.5px] font-bold text-m-blue-light hover:underline uppercase tracking-widest cursor-pointer"
                                  >
                                    + Add New Case
                                  </button>
                                </div>

                                {cases.length === 0 ? (
                                  <div className="text-[9px] text-muted italic px-2 py-3 border border-hairline/30 bg-canvas/30 text-center">
                                    No visa cases yet. Click "+ Add New Case" to create one and generate a document upload link.
                                  </div>
                                ) : (
                                  cases.map(c => {
                                    const url = portalUrl(a.name);
                                    const copyKey = `portal-${c.id}`;
                                    return (
                                      <div key={c.id} className="bg-canvas border border-hairline p-3 flex items-center gap-4">
                                        <div className="flex-1 min-w-0 space-y-0.5">
                                          <div className="flex items-center gap-2">
                                            <span className={`text-[8.5px] font-bold px-1.5 py-0.5 border uppercase ${statusColor(c.status)}`}>{c.status}</span>
                                            <span className="text-[9.5px] font-bold text-white uppercase">{c.country}</span>
                                            <span className="text-[8.5px] text-muted">{c.visa_type} Visa</span>
                                            {c.travel_date && <span className="text-[8.5px] text-muted font-mono">· Travel: {c.travel_date}</span>}
                                          </div>
                                          {/* Portal link */}
                                          <div className="flex items-center gap-2 bg-surface-soft border border-hairline/40 px-2 py-1.5 mt-1">
                                            <Link2 className="h-2.5 w-2.5 text-m-blue-light flex-shrink-0" />
                                            <span className="text-[8.5px] font-mono text-m-blue-light truncate flex-1">{url}</span>
                                          </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                          <button
                                            onClick={e => { e.stopPropagation(); copyLink(url, copyKey); }}
                                            className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-black text-[8.5px] font-bold uppercase tracking-wider hover:bg-white/90 transition-colors cursor-pointer"
                                            style={{ borderRadius: '0px' }}
                                          >
                                            {copied === copyKey ? <CheckCheck className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                                            {copied === copyKey ? 'Copied!' : 'Copy Link'}
                                          </button>
                                          <a
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={e => e.stopPropagation()}
                                            className="flex items-center gap-1 px-2.5 py-1.5 border border-hairline text-muted hover:text-white hover:border-white text-[8.5px] font-bold uppercase tracking-wider transition-colors"
                                            style={{ borderRadius: '0px' }}
                                          >
                                            <ExternalLink className="h-3 w-3" /> Open
                                          </a>
                                          <a
                                            href={`/cases/${c.id}`}
                                            onClick={e => e.stopPropagation()}
                                            className="flex items-center gap-1 px-2.5 py-1.5 border border-hairline text-muted hover:text-white hover:border-white text-[8.5px] font-bold uppercase tracking-wider transition-colors"
                                            style={{ borderRadius: '0px' }}
                                          >
                                            <FileText className="h-3 w-3" /> Case
                                          </a>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* ── Multi-step Modal ───────────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div ref={modalRef} className="bg-surface-card border border-hairline w-full max-w-xl shadow-2xl" style={{ borderRadius: '0px' }}>

            {/* Modal header with step indicator */}
            <div className="px-6 py-4 border-b border-hairline bg-surface-soft flex items-center justify-between">
              <div className="flex items-center gap-3">
                {step !== 'done' && (
                  <div className="flex items-center gap-1.5">
                    {(['applicant', 'visa'] as Step[]).map((s, i) => (
                      <React.Fragment key={s}>
                        <div className={`h-5 w-5 flex items-center justify-center text-[8px] font-bold border ${step === s ? 'bg-white text-black border-white' : ((step as string) === 'done' || (s === 'applicant' && step === 'visa')) ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-surface-card text-muted border-hairline'}`}>
                          {((step as string) === 'done' || (s === 'applicant' && step === 'visa')) ? <Check className="h-2.5 w-2.5" /> : i + 1}
                        </div>
                        {i < 1 && <div className="h-px w-4 bg-hairline" />}
                      </React.Fragment>
                    ))}
                  </div>
                )}
                <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                  {step === 'applicant' && 'Step 1 — Applicant Details'}
                  {step === 'visa' && 'Step 2 — Visa Type & Country'}
                  {step === 'done' && 'Case Created — Share Upload Link'}
                </h3>
              </div>
              <button onClick={handleClose} className="text-muted hover:text-white transition-colors cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* ── Step 1: Applicant form ── */}
            {step === 'applicant' && (
              <form onSubmit={handleStep1} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Full Name *</label>
                    <input required value={name} onChange={e => setName(e.target.value)} placeholder="AMIT SHARMA" className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Passport Number *</label>
                    <input required value={passport} onChange={e => setPassport(e.target.value)} placeholder="Z1234567" className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Date of Birth *</label>
                    <input type="date" required value={dob} onChange={e => setDob(e.target.value)} className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Nationality *</label>
                    <input required value={nationality} onChange={e => setNationality(e.target.value)} placeholder="INDIAN" className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Phone</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="amit@gmail.com" className={inputCls} style={{ borderRadius: '0px' }} />
                  </div>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Address</label>
                  <textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} placeholder="Residential address" className={`${inputCls} resize-none`} style={{ borderRadius: '0px' }} />
                </div>
                <div className="flex justify-end pt-2 border-t border-hairline gap-2">
                  <button type="button" onClick={handleClose} className="px-4 py-2 text-[9px] font-bold uppercase text-muted hover:text-white border border-hairline cursor-pointer">Cancel</button>
                  <button type="submit" className="flex items-center gap-2 px-5 py-2.5 bg-white text-black text-[9px] font-bold uppercase tracking-widest hover:bg-white/90 cursor-pointer" style={{ borderRadius: '0px' }}>
                    Next — Select Visa <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </form>
            )}

            {/* ── Step 2: Visa type + Country ── */}
            {step === 'visa' && (
              <form onSubmit={handleStep2} className="p-6 space-y-4">

                {/* Visa type selector */}
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-2">Visa Type *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {VISA_TYPES.map(vt => (
                      <button
                        key={vt} type="button"
                        onClick={() => setVisaType(vt)}
                        className={`py-2.5 text-[9px] font-bold uppercase tracking-widest border transition-colors cursor-pointer ${visaType === vt ? 'bg-white text-black border-white' : 'bg-surface-soft text-muted border-hairline hover:border-white hover:text-white'}`}
                        style={{ borderRadius: '0px' }}
                      >
                        {vt === 'Tourist' && <Globe className="h-3 w-3 mx-auto mb-1" />}
                        {vt === 'Business' && <Briefcase className="h-3 w-3 mx-auto mb-1" />}
                        {vt === 'Sponsored' && <Users className="h-3 w-3 mx-auto mb-1" />}
                        {vt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Region group */}
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-2">Destination Region *</label>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {Object.keys(COUNTRY_GROUPS).map(g => (
                      <button
                        key={g} type="button"
                        onClick={() => { setSelectedGroup(g); setSelectedCountry(COUNTRY_GROUPS[g][0]); }}
                        className={`px-3 py-2 text-[9px] font-bold uppercase tracking-wide border text-left transition-colors cursor-pointer ${selectedGroup === g ? 'bg-white text-black border-white' : 'bg-surface-soft text-muted border-hairline hover:border-white hover:text-white'}`}
                        style={{ borderRadius: '0px' }}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Country selector */}
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-2">Specific Country *</label>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {(COUNTRY_GROUPS[selectedGroup] || []).map(c => (
                      <button
                        key={c} type="button"
                        onClick={() => setSelectedCountry(c)}
                        className={`px-2.5 py-1 text-[8.5px] font-bold uppercase border transition-colors cursor-pointer ${selectedCountry === c ? 'bg-white text-black border-white' : 'bg-surface-soft text-muted border-hairline hover:border-white hover:text-white'}`}
                        style={{ borderRadius: '0px' }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Travel date */}
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Expected Travel Date</label>
                  <input type="date" value={travelDate} onChange={e => setTravelDate(e.target.value)} className={inputCls} style={{ borderRadius: '0px' }} />
                </div>

                {/* Preview */}
                <div className="bg-canvas border border-hairline p-3 text-[9px] font-mono text-muted flex items-center gap-2">
                  <span className="text-white font-bold">{name.toUpperCase() || 'APPLICANT'}</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                  <span className="text-m-blue-light font-bold">{visaType} Visa</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                  <span className="text-white font-bold">{selectedCountry}</span>
                </div>

                <div className="flex justify-between pt-2 border-t border-hairline gap-2">
                  <button type="button" onClick={() => setStep('applicant')} className="px-4 py-2 text-[9px] font-bold uppercase text-muted hover:text-white border border-hairline cursor-pointer">← Back</button>
                  <button type="submit" className="flex items-center gap-2 px-5 py-2.5 bg-white text-black text-[9px] font-bold uppercase tracking-widest hover:bg-white/90 cursor-pointer" style={{ borderRadius: '0px' }}>
                    Create Case & Generate Link
                  </button>
                </div>
              </form>
            )}

            {/* ── Step 3: Done — show portal link ── */}
            {step === 'done' && result && (
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 p-3">
                  <CheckCheck className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Case Created Successfully</div>
                    <div className="text-[9px] text-muted font-mono mt-0.5">
                      {result.applicant.name} · {result.visaCase.visa_type} Visa · {result.visaCase.country}
                    </div>
                  </div>
                </div>

                {/* Portal link box */}
                <div>
                  <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-2">
                    📎 Client Document Upload Link — Send this to the applicant
                  </label>
                  <div className="bg-canvas border border-hairline p-3 space-y-2">
                    <div className="flex items-center gap-2 bg-surface-soft border border-hairline/40 px-3 py-2">
                      <Link2 className="h-3 w-3 text-m-blue-light flex-shrink-0" />
                      <span className="text-[9.5px] font-mono text-m-blue-light truncate flex-1">{result.portalUrl}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => copyLink(result.portalUrl, 'done')}
                        className="flex items-center justify-center gap-1.5 py-2 bg-white text-black text-[9px] font-bold uppercase tracking-widest hover:bg-white/90 cursor-pointer"
                        style={{ borderRadius: '0px' }}
                      >
                        {copied === 'done' ? <><CheckCheck className="h-3 w-3 text-emerald-600" />Copied!</> : <><Copy className="h-3 w-3" />Copy Link</>}
                      </button>
                      <a
                        href={result.portalUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2 border border-hairline text-muted hover:text-white hover:border-white text-[9px] font-bold uppercase tracking-widest transition-colors"
                        style={{ borderRadius: '0px' }}
                      >
                        <ExternalLink className="h-3 w-3" /> Preview Portal
                      </a>
                    </div>
                  </div>
                </div>

                {/* What the client sees */}
                <div className="border border-hairline/30 bg-surface-soft/30 p-3 text-[9px] text-muted space-y-1">
                  <span className="text-[8.5px] font-bold text-white uppercase tracking-wider block">What the client sees on this link:</span>
                  <div className="font-mono space-y-0.5">
                    <div>✓ Their name and case number</div>
                    <div>✓ List of required documents for {result.visaCase.country} {result.visaCase.visa_type} Visa</div>
                    <div>✓ Upload button for each document</div>
                    <div>✓ Real-time status (Uploaded / Under Review / Approved)</div>
                    <div>✓ Embassy instructions per document</div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-hairline">
                  <button onClick={handleClose} className="flex-1 py-2.5 border border-hairline text-muted hover:text-white text-[9px] font-bold uppercase tracking-widest transition-colors cursor-pointer">
                    Done
                  </button>
                  <a
                    href={`/cases/${result.visaCase.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-white text-white text-[9px] font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
                    style={{ borderRadius: '0px' }}
                  >
                    <FileText className="h-3.5 w-3.5" /> Open Case File
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
