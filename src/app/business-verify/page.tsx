'use client';

import React, { useState, useRef, useCallback } from 'react';
import Sidebar from '@/components/sidebar';
import {
  Building2, Globe, Search, Phone, Mail, User, ExternalLink,
  CheckCircle2, XCircle, AlertTriangle, ChevronDown, ChevronUp,
  Copy, CheckCheck, Loader2, Zap, FileText, MapPin, Hash,
  Briefcase, Users, ShieldCheck, ShieldAlert, Shield, Terminal,
  AtSign, ArrowRight,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────

interface CompanyVerification {
  exists: boolean;
  officialWebsite: string | null;
  officialDomain: string | null;
  address: string | null;
  phone: string | null;
  registrationNumber: string | null;
  linkedinCompanyPage: string | null;
  verificationSources: string[];
}

interface HostContact {
  url: string;
  name: string | null;
  jobTitle: string | null;
  email: string | null;
  emails: string[];
  phone: string | null;
  address: string | null;
  snippet: string;
  confidence: 'high' | 'medium' | 'low';
  isLinkedIn: boolean;
  synthesized: boolean;
}

interface LogLine { msg: string; phase: number; }

const PHASES = [
  { n: 1, label: 'Verify Host Company', icon: Building2,  color: '#10b981' },
  { n: 2, label: 'Find Host Contact',   icon: Users,      color: '#0A66C2' },
  { n: 3, label: 'Find Meeting Contact',icon: Briefcase,  color: '#f59e0b' },
  { n: 4, label: 'Email Synthesis',     icon: AtSign,     color: '#a855f7' },
];

// ── Component ─────────────────────────────────────────────────────────────

export default function BusinessVerifyPage() {
  const [role, setRole] = useState('visa_officer');

  // Form state
  const [senderCompany, setSenderCompany]   = useState('');
  const [hostCompany, setHostCompany]       = useState('');
  const [hostCity, setHostCity]             = useState('');
  const [hostCountry, setHostCountry]       = useState('');
  const [purpose, setPurpose]               = useState('');

  // Result state
  const [loading, setLoading]             = useState(false);
  const [isDone, setIsDone]               = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [companyVerification, setCompanyVerification] = useState<CompanyVerification | null>(null);
  const [contacts, setContacts]           = useState<HostContact[]>([]);
  const [logs, setLogs]                   = useState<LogLine[]>([]);
  const [phaseStatuses, setPhaseStatuses] = useState<Record<number, 'idle'|'running'|'done'>>({ 1:'idle', 2:'idle', 3:'idle', 4:'idle' });
  const [expandedIdx, setExpandedIdx]     = useState<number | null>(null);
  const [copied, setCopied]               = useState<string | null>(null);

  const logEndRef = useRef<HTMLDivElement>(null);

  const handleRoleChange = (r: string) => {
    setRole(r);
    if (typeof window !== 'undefined') localStorage.setItem('vcms_sim_role', r);
  };

  const pushLog = useCallback((l: LogLine) => {
    setLogs(prev => [...prev.slice(-200), l]);
    setTimeout(() => logEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
  }, []);

  const setPhase = (n: number, status: 'idle'|'running'|'done') => {
    setPhaseStatuses(prev => ({ ...prev, [n]: status }));
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    });
  };

  const reset = () => {
    setLoading(false);
    setIsDone(false);
    setError(null);
    setCompanyVerification(null);
    setContacts([]);
    setLogs([]);
    setPhaseStatuses({ 1:'idle', 2:'idle', 3:'idle', 4:'idle' });
    setExpandedIdx(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostCompany.trim()) return;
    reset();
    setLoading(true);

    try {
      const res = await fetch('/api/business-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderCompany, hostCompany, hostCity, hostCountry, purpose }),
      });

      if (!res.ok || !res.body) throw new Error('Server error. Please try again.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentPhase = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          let eventType = '', dataStr = '';
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            if (line.startsWith('data: '))  dataStr  = line.slice(6).trim();
          }
          if (!eventType || !dataStr) continue;
          try {
            const p = JSON.parse(dataStr);
            switch (eventType) {
              case 'phase':
                if (currentPhase > 0) setPhase(currentPhase, 'done');
                currentPhase = p.n;
                setPhase(p.n, 'running');
                break;
              case 'log':
                pushLog({ msg: p.msg, phase: p.phase ?? currentPhase });
                break;
              case 'company_verified':
                setCompanyVerification(p.result);
                break;
              case 'host_contact':
                setContacts(prev => {
                  const idx = prev.findIndex(c => c.url === p.contact.url);
                  if (idx !== -1) {
                    const updated = [...prev];
                    updated[idx] = p.contact;
                    return updated;
                  }
                  return [...prev, p.contact].sort((a, b) => {
                    const o: Record<string, number> = { high: 0, medium: 1, low: 2 };
                    return o[a.confidence] - o[b.confidence];
                  });
                });
                break;
              case 'done':
                if (currentPhase > 0) setPhase(currentPhase, 'done');
                setIsDone(true);
                break;
              case 'error':
                setError(p.message);
                break;
            }
          } catch { /* ignore */ }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const badgeCfg = (c: 'high'|'medium'|'low') => {
    if (c === 'high')   return { label: 'HIGH MATCH',    icon: ShieldCheck, cls: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' };
    if (c === 'medium') return { label: 'PARTIAL MATCH', icon: ShieldAlert, cls: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
    return               { label: 'LOW MATCH',           icon: Shield,      cls: 'text-muted border-hairline bg-surface-soft/30' };
  };

  const phaseColor = (n: number) => PHASES[n - 1]?.color || '#64748b';

  const InfoRow = ({ icon: Icon, label, value, copyable }: { icon: React.ElementType; label: string; value: string | null; copyable?: boolean }) => (
    value ? (
      <div className="flex items-start gap-2.5 py-2 border-b border-hairline/30 last:border-0">
        <Icon className="h-3 w-3 text-muted mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-[8px] font-bold text-muted uppercase tracking-widest block">{label}</span>
          <span className="text-[10px] text-white font-mono break-all">{value}</span>
        </div>
        {copyable && (
          <button onClick={() => copyText(value, label)} className="flex-shrink-0 text-muted hover:text-white cursor-pointer mt-0.5">
            {copied === label ? <CheckCheck className="h-2.5 w-2.5 text-emerald-400" /> : <Copy className="h-2.5 w-2.5" />}
          </button>
        )}
      </div>
    ) : null
  );

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <div className="flex-1 flex flex-col h-screen overflow-hidden">

        {/* ── Header */}
        <div className="relative w-full h-14 bg-black flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/50 to-transparent" />
          <div className="absolute inset-0 flex items-center px-6 gap-3">
            <Building2 className="h-4.5 w-4.5 text-emerald-400 flex-shrink-0" />
            <div>
              <h1 className="text-xs font-display font-bold text-white uppercase tracking-wider">Business Visit Verifier</h1>
              <span className="text-[8.5px] text-muted font-mono">VERIFY HOST COMPANY · FIND TRAVEL CONTACT · CONFIRM MEETING PERSON</span>
            </div>
            <div className="ml-auto flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1">
              <div className={`h-1.5 w-1.5 rounded-full ${loading ? 'bg-amber-400 animate-ping' : isDone ? 'bg-emerald-400' : 'bg-muted'}`} />
              <span className="text-[8.5px] text-emerald-400 font-bold uppercase tracking-widest">
                {loading ? 'Verifying...' : isDone ? 'Complete' : 'Ready'}
              </span>
            </div>
          </div>
        </div>
        <div className="m-stripe w-full flex-shrink-0" />

        <div className="flex-1 flex overflow-hidden min-h-0">

          {/* ─ Left: Input form + Phase tracker */}
          <div className="w-[320px] border-r border-hairline flex flex-col bg-surface-soft/20 flex-shrink-0 overflow-y-auto">
            <div className="p-5 space-y-5">

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                <h2 className="text-[9px] font-bold text-muted uppercase tracking-widest border-b border-hairline pb-2">Visit Details</h2>

                {/* Sender company */}
                <div>
                  <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1">
                    Applicant's Company (Who is sending them?)
                  </label>
                  <input
                    type="text" value={senderCompany} onChange={e => setSenderCompany(e.target.value)}
                    placeholder="e.g. Infosys Chennai"
                    className="w-full bg-surface-card border border-hairline px-2.5 py-2 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                    style={{ borderRadius: '0px' }}
                  />
                </div>

                {/* Arrow divider */}
                <div className="flex items-center justify-center gap-2 text-[9px] text-muted">
                  <div className="flex-1 h-px bg-hairline" />
                  <ArrowRight className="h-3 w-3 text-m-blue-light" />
                  <span className="font-bold uppercase tracking-widest text-m-blue-light">going to</span>
                  <ArrowRight className="h-3 w-3 text-m-blue-light" />
                  <div className="flex-1 h-px bg-hairline" />
                </div>

                {/* Host company */}
                <div>
                  <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1">
                    Host Company <span className="text-m-red">*</span>
                  </label>
                  <input
                    type="text" value={hostCompany} onChange={e => setHostCompany(e.target.value)} required
                    placeholder="e.g. Infosys New York"
                    className="w-full bg-surface-card border border-hairline px-2.5 py-2 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                    style={{ borderRadius: '0px' }}
                  />
                </div>

                {/* Host city + country */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1">City</label>
                    <input
                      type="text" value={hostCity} onChange={e => setHostCity(e.target.value)}
                      placeholder="New York"
                      className="w-full bg-surface-card border border-hairline px-2.5 py-2 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1">Country</label>
                    <input
                      type="text" value={hostCountry} onChange={e => setHostCountry(e.target.value)}
                      placeholder="USA"
                      className="w-full bg-surface-card border border-hairline px-2.5 py-2 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                </div>

                {/* Purpose */}
                <div>
                  <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1">Purpose of Visit</label>
                  <input
                    type="text" value={purpose} onChange={e => setPurpose(e.target.value)}
                    placeholder="e.g. Business meeting, Tech conference, Sales..."
                    className="w-full bg-surface-card border border-hairline px-2.5 py-2 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                    style={{ borderRadius: '0px' }}
                  />
                </div>

                <button
                  type="submit" disabled={loading || !hostCompany.trim()}
                  className="w-full flex items-center justify-center gap-1.5 py-3 bg-white text-black text-[9px] font-bold uppercase tracking-widest hover:bg-white/90 transition-colors disabled:opacity-50 cursor-pointer"
                  style={{ borderRadius: '0px' }}
                >
                  {loading
                    ? <><Loader2 className="h-3 w-3 animate-spin" />Verifying...</>
                    : <><Zap className="h-3 w-3" />Verify & Find Contacts</>}
                </button>
              </form>

              {/* Phase tracker */}
              <div className="space-y-1.5 pt-1 border-t border-hairline">
                <span className="text-[8.5px] font-bold text-muted uppercase tracking-widest block pt-2">Verification Pipeline</span>
                {PHASES.map(ph => {
                  const Icon = ph.icon;
                  const status = phaseStatuses[ph.n];
                  return (
                    <div
                      key={ph.n}
                      className={`flex items-center gap-2 px-2.5 py-2 border transition-all ${
                        status === 'running' ? 'border-white/20 bg-white/5' :
                        status === 'done'    ? 'border-hairline/20 opacity-50' :
                                              'border-hairline/10 opacity-20'
                      }`}
                    >
                      <div
                        className="h-5 w-5 flex items-center justify-center flex-shrink-0"
                        style={{ border: `1px solid ${status !== 'idle' ? ph.color + '50' : '#374151'}`, backgroundColor: status !== 'idle' ? `${ph.color}15` : 'transparent' }}
                      >
                        {status === 'running' ? <Loader2 className="h-2.5 w-2.5 animate-spin" style={{ color: ph.color }} />
                          : status === 'done'  ? <CheckCircle2 className="h-2.5 w-2.5" style={{ color: ph.color }} />
                          : <Icon className="h-2.5 w-2.5 text-muted/30" />}
                      </div>
                      <div>
                        <div className="text-[8px] font-bold uppercase" style={{ color: status !== 'idle' ? ph.color : '#374151' }}>Phase {ph.n}</div>
                        <div className="text-[7.5px] text-muted">{ph.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Example */}
              <div className="border-t border-hairline pt-3 space-y-2">
                <span className="text-[8.5px] font-bold text-muted uppercase tracking-widest">Try an Example</span>
                <button
                  onClick={() => { setSenderCompany('Infosys Chennai'); setHostCompany('Infosys'); setHostCity('New York'); setHostCountry('USA'); setPurpose('Business Meeting'); }}
                  className="w-full text-left px-2.5 py-2 bg-surface-soft border border-hairline hover:border-white transition-colors cursor-pointer"
                >
                  <div className="text-[9px] font-bold text-white">Infosys Chennai → Infosys New York</div>
                  <div className="text-[8px] text-muted font-mono">Business Meeting</div>
                </button>
                <button
                  onClick={() => { setSenderCompany('TCS Bangalore'); setHostCompany('Microsoft'); setHostCity('Seattle'); setHostCountry('USA'); setPurpose('Tech conference'); }}
                  className="w-full text-left px-2.5 py-2 bg-surface-soft border border-hairline hover:border-white transition-colors cursor-pointer"
                >
                  <div className="text-[9px] font-bold text-white">TCS Bangalore → Microsoft Seattle</div>
                  <div className="text-[8px] text-muted font-mono">Tech Conference</div>
                </button>
              </div>
            </div>
          </div>

          {/* ─ Center: Terminal */}
          <div className="w-[270px] border-r border-hairline flex flex-col bg-canvas flex-shrink-0">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-hairline/40">
              <Terminal className="h-3 w-3 text-muted" />
              <span className="text-[8px] font-bold text-muted uppercase tracking-widest">Agent Log</span>
              {loading && <Loader2 className="h-2.5 w-2.5 text-emerald-400 animate-spin ml-auto" />}
              {isDone && !loading && <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400 ml-auto" />}
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 font-mono text-[8px] min-h-0">
              {logs.length === 0
                ? <span className="text-muted/40 italic">Waiting...</span>
                : logs.map((l, i) => {
                    const ph = PHASES[l.phase - 1];
                    return (
                      <div key={i} className="flex gap-1.5 leading-relaxed">
                        {ph && (
                          <span className="flex-shrink-0 self-start mt-0.5 text-[7px] font-bold px-1 py-0.5"
                            style={{ color: ph.color, border: `1px solid ${ph.color}40`, backgroundColor: `${ph.color}15` }}>
                            P{l.phase}
                          </span>
                        )}
                        <span style={{ color: ph?.color || '#94a3b8' }}>{l.msg}</span>
                      </div>
                    );
                  })
              }
              <div ref={logEndRef} />
            </div>
          </div>

          {/* ─ Right: Results */}
          <div className="flex-1 overflow-y-auto p-5 min-h-0 space-y-5">

            {error && (
              <div className="bg-m-red/5 border border-m-red/20 p-3 flex items-start gap-2">
                <XCircle className="h-4 w-4 text-m-red mt-0.5 flex-shrink-0" />
                <p className="text-[10px] text-white font-mono">{error}</p>
              </div>
            )}

            {/* Empty state */}
            {!loading && !companyVerification && !error && (
              <div className="flex flex-col items-center justify-center h-full opacity-40 text-center space-y-3">
                <Building2 className="h-12 w-12 text-muted" />
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider">Business Visit Verifier</p>
                  <p className="text-[9px] text-muted/60 font-mono mt-1">
                    Enter the host company details → the agent will<br/>
                    verify the company exists and find who signs<br/>
                    invitation letters / handles business visitors.
                  </p>
                </div>
              </div>
            )}

            {/* ── Company Verification Card */}
            {companyVerification && (
              <div className={`border p-4 space-y-3 ${companyVerification.exists ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    {companyVerification.exists
                      ? <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      : <AlertTriangle className="h-4 w-4 text-amber-400" />}
                    Company Verification — {hostCompany}
                  </h2>
                  <span className={`text-[8.5px] font-bold px-2 py-0.5 border uppercase tracking-wider ${companyVerification.exists ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-amber-400 border-amber-500/30 bg-amber-500/10'}`}>
                    {companyVerification.exists ? '✓ VERIFIED' : '⚠ UNVERIFIED'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-6 divide-x divide-hairline/30">
                  <div className="space-y-0 pr-4">
                    <InfoRow icon={Globe}    label="Official Website" value={companyVerification.officialDomain} copyable />
                    <InfoRow icon={MapPin}   label="Address"          value={companyVerification.address} copyable />
                    <InfoRow icon={Phone}    label="Phone"            value={companyVerification.phone} copyable />
                    <InfoRow icon={Hash}     label="Registration No." value={companyVerification.registrationNumber} copyable />
                  </div>
                  <div className="space-y-0 pl-4">
                    <InfoRow icon={ExternalLink} label="LinkedIn Page" value={companyVerification.linkedinCompanyPage} copyable />
                    <div className="pt-2">
                      <span className="text-[8px] font-bold text-muted uppercase tracking-widest block mb-1.5">Verified via</span>
                      <div className="flex flex-wrap gap-1">
                        {companyVerification.verificationSources.map(s => (
                          <span key={s} className="text-[8px] font-bold px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{s}</span>
                        ))}
                        {companyVerification.verificationSources.length === 0 && (
                          <span className="text-[8.5px] text-muted italic">No sources confirmed</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {companyVerification.officialWebsite && (
                  <a href={companyVerification.officialWebsite} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[9px] font-bold text-m-blue-light hover:underline">
                    <ExternalLink className="h-3 w-3" /> Open Official Website
                  </a>
                )}
              </div>
            )}

            {/* ── Host Contacts */}
            {contacts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[9px] font-bold text-muted uppercase tracking-widest">
                    Host Contact(s) Found — {contacts.length}
                    {loading && <span className="text-m-blue-light animate-pulse ml-1">· scanning...</span>}
                    {isDone && <span className="text-emerald-400 ml-1">· done</span>}
                  </h2>
                  <div className="flex gap-2 text-[8px] font-mono">
                    <span className="text-emerald-400">{contacts.filter(c => c.confidence === 'high').length} high</span>
                    <span className="text-amber-400">{contacts.filter(c => c.confidence === 'medium').length} med</span>
                  </div>
                </div>

                {contacts.map((c, i) => {
                  const badge = badgeCfg(c.confidence);
                  const BadgeIcon = badge.icon;
                  const isExpanded = expandedIdx === i;

                  return (
                    <div key={`${c.url}-${i}`}
                      className={`bg-surface-card border ${c.confidence === 'high' ? 'border-emerald-500/30' : c.confidence === 'medium' ? 'border-amber-500/20' : 'border-hairline'}`}
                      style={{ borderRadius: '0px' }}>
                      <div className="p-4 space-y-3">

                        {/* Header */}
                        <div className="flex items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              {c.isLinkedIn && (
                                <span className="text-[7.5px] font-bold px-1.5 py-0.5 text-[#5FA8D3] border border-[#0A66C2]/30 bg-[#0A66C2]/10 uppercase">
                                  LinkedIn
                                </span>
                              )}
                              {c.synthesized && (
                                <span className="text-[7.5px] font-bold px-1.5 py-0.5 text-purple-400 border border-purple-500/30 bg-purple-500/10">
                                  EMAIL GUESSED
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-white uppercase tracking-wide">{c.name || 'Unknown Name'}</div>
                            {c.jobTitle && <div className="text-[9.5px] text-m-blue-light font-mono mt-0.5">{c.jobTitle}</div>}
                            <a href={c.url} target="_blank" rel="noopener noreferrer"
                              className="text-[8.5px] text-muted hover:text-m-blue-light font-mono flex items-center gap-1 mt-0.5 truncate">
                              <ExternalLink className="h-2 w-2 flex-shrink-0" />{c.url}
                            </a>
                          </div>
                          <span className={`flex-shrink-0 flex items-center gap-1 text-[7.5px] px-1.5 py-0.5 border font-bold uppercase ${badge.cls}`}>
                            <BadgeIcon className="h-2.5 w-2.5" />{badge.label}
                          </span>
                        </div>

                        {/* Contact fields */}
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label: 'EMAIL', value: c.email, key: `em-${i}`, Icon: Mail },
                            { label: 'PHONE', value: c.phone, key: `ph-${i}`, Icon: Phone },
                            { label: 'ADDRESS', value: c.address, key: `ad-${i}`, Icon: MapPin },
                          ].map(({ label, value, key, Icon }) => (
                            <div key={label} className={`p-2 border space-y-0.5 ${value ? 'bg-surface-soft border-hairline' : 'bg-canvas/20 border-hairline/10 opacity-25'}`}>
                              <div className="flex items-center gap-1">
                                <Icon className="h-2.5 w-2.5 text-muted" />
                                <span className="text-[7px] font-bold text-muted uppercase tracking-widest">{label}</span>
                              </div>
                              {value ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-[8.5px] text-white font-mono truncate flex-1">{value}</span>
                                  <button onClick={() => copyText(value, key)} className="flex-shrink-0 text-muted hover:text-white cursor-pointer">
                                    {copied === key ? <CheckCheck className="h-2.5 w-2.5 text-emerald-400" /> : <Copy className="h-2.5 w-2.5" />}
                                  </button>
                                </div>
                              ) : <span className="text-[8px] text-muted/40 italic">—</span>}
                            </div>
                          ))}
                        </div>

                        {/* All email variants (synthesized) */}
                        {c.synthesized && c.emails.length > 1 && (
                          <div className="space-y-1">
                            <span className="text-[7.5px] font-bold text-purple-400 uppercase">Pattern-guessed email variants (verify before use):</span>
                            <div className="flex flex-wrap gap-1">
                              {c.emails.map(email => (
                                <button key={email} onClick={() => copyText(email, email)}
                                  className="px-1.5 py-0.5 bg-purple-500/10 border border-purple-500/20 text-[8.5px] text-purple-300 font-mono hover:bg-purple-500/20 cursor-pointer">
                                  {email}{copied === email && <CheckCheck className="inline h-2 w-2 text-emerald-400 ml-1" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* All confirmed emails */}
                        {!c.synthesized && c.emails.length > 1 && (
                          <div className="flex flex-wrap gap-1">
                            {c.emails.map(email => (
                              <button key={email} onClick={() => copyText(email, email)}
                                className="px-1.5 py-0.5 bg-surface-soft border border-hairline text-[8.5px] text-white font-mono hover:border-white cursor-pointer">
                                {email}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Expand raw */}
                        <button onClick={() => setExpandedIdx(isExpanded ? null : i)}
                          className="w-full flex items-center justify-between px-2 py-1 border border-hairline/30 hover:border-muted text-[7.5px] font-bold uppercase tracking-widest text-muted/50 hover:text-white transition-colors cursor-pointer">
                          <span>Raw Scraped Content</span>
                          {isExpanded ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4">
                          <pre className="bg-canvas border border-hairline p-2.5 font-mono text-[8px] text-body/70 leading-relaxed whitespace-pre-wrap select-text max-h-36 overflow-y-auto">
                            {c.snippet || 'No content.'}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Skeleton while loading */}
            {loading && contacts.length === 0 && companyVerification && (
              <div className="space-y-3 mt-2">
                {[1, 2].map(i => (
                  <div key={i} className="bg-surface-card border border-hairline p-4 animate-pulse space-y-2">
                    <div className="h-3 w-1/2 bg-surface-soft" />
                    <div className="h-2 w-1/3 bg-surface-soft" />
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <div className="h-8 bg-surface-soft" /> <div className="h-8 bg-surface-soft" /> <div className="h-8 bg-surface-soft" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
