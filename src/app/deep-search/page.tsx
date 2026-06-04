'use client';

import React, { useState, useRef, useCallback } from 'react';
import Sidebar from '@/components/sidebar';
import {
  Search, User, Phone, Mail, ExternalLink, ChevronDown, ChevronUp,
  Copy, CheckCheck, Loader2, Globe, ShieldCheck, ShieldAlert, Shield,
  Terminal, ScanSearch, CheckCircle2, XCircle, Zap, Building2,
  Newspaper, BookUser, AtSign, AlertCircle,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────

interface Contact {
  source: string;
  url: string;
  phase: number;
  name: string | null;
  headline: string | null;
  email: string | null;
  allEmails: string[];
  phone: string | null;
  locationHint?: string | null;
  snippet: string;
  confidence: 'high' | 'medium' | 'low';
  synthesized?: boolean;
}

interface LogLine {
  msg: string;
  phase: number;
}

interface PhaseInfo {
  n: number;
  label: string;
  status: 'idle' | 'running' | 'done';
  icon: React.ElementType;
  color: string;
}

const PHASE_META: Omit<PhaseInfo, 'status'>[] = [
  { n: 1, label: 'Company Website Direct Scrape',       icon: Building2,  color: '#10b981' },
  { n: 2, label: 'LinkedIn Exact Profile Search',       icon: BookUser,   color: '#0A66C2' },
  { n: 3, label: 'Press & Media Named Mentions',        icon: Newspaper,  color: '#f59e0b' },
  { n: 4, label: 'Indian Directories (Naukri etc.)',    icon: Globe,      color: '#e84c3d' },
  { n: 5, label: 'Email Pattern Synthesis',             icon: AtSign,     color: '#a855f7' },
];

const SOURCE_COLORS: Record<string, string> = {
  'LinkedIn':       '#0A66C2',
  'Company Website':'#10b981',
  'Press/Media':    '#f59e0b',
  'Naukri':         '#21529d',
  'JustDial':       '#e84c3d',
  'AmbitionBox':    '#7c3aed',
  'India Directory':'#64748b',
};

// ── Component ─────────────────────────────────────────────────────────────

export default function DeepSearchPage() {
  const [role, setRole] = useState('visa_officer');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [parsedQuery, setParsedQuery] = useState<{ role: string; company: string; location: string } | null>(null);
  const [phases, setPhases] = useState<PhaseInfo[]>(PHASE_META.map(p => ({ ...p, status: 'idle' })));
  const [isDone, setIsDone] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);

  const handleRoleChange = (r: string) => {
    setRole(r);
    if (typeof window !== 'undefined') localStorage.setItem('vcms_sim_role', r);
  };

  const pushLog = useCallback((l: LogLine) => {
    setLogs(prev => [...prev.slice(-200), l]);
    setTimeout(() => logEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
  }, []);

  const setPhaseStatus = (n: number, status: PhaseInfo['status']) => {
    setPhases(prev => prev.map(p => p.n === n ? { ...p, status } : p));
  };

  const resetState = () => {
    setContacts([]);
    setLogs([]);
    setParsedQuery(null);
    setPhases(PHASE_META.map(p => ({ ...p, status: 'idle' })));
    setError(null);
    setIsDone(false);
    setExpandedIdx(null);
  };

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    resetState();
    setLoading(true);

    try {
      const res = await fetch('/api/deep-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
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
          let eventType = '';
          let dataStr = '';
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            if (line.startsWith('data: ')) dataStr = line.slice(6).trim();
          }
          if (!eventType || !dataStr) continue;
          try {
            const payload = JSON.parse(dataStr);
            switch (eventType) {
              case 'parsed':
                setParsedQuery(payload.parsed);
                break;
              case 'phase':
                if (currentPhase > 0) setPhaseStatus(currentPhase, 'done');
                currentPhase = payload.n;
                setPhaseStatus(payload.n, 'running');
                break;
              case 'log':
                pushLog({ msg: payload.msg, phase: payload.phase ?? currentPhase });
                break;
              case 'contact':
                setContacts(prev => {
                  if (prev.some(c => c.url === payload.contact.url && !payload.contact.synthesized)) return prev;
                  // If synthesized update, replace existing
                  if (payload.contact.synthesized) {
                    const idx = prev.findIndex(c => c.url === payload.contact.url);
                    if (idx !== -1) {
                      const updated = [...prev];
                      updated[idx] = payload.contact;
                      return updated.sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.confidence] - ({ high: 0, medium: 1, low: 2 }[b.confidence])));
                    }
                  }
                  const updated = [...prev, payload.contact];
                  const o: Record<string, number> = { high: 0, medium: 1, low: 2 };
                  return updated.sort((a, b) => o[a.confidence] - o[b.confidence]);
                });
                break;
              case 'done':
                if (currentPhase > 0) setPhaseStatus(currentPhase, 'done');
                setIsDone(true);
                break;
              case 'error':
                setError(payload.message);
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

  const examples = [
    'HR Manager for Google in Tamil Nadu',
    'Talent Acquisition Lead at TCS in Chennai',
    'Head of People at Freshworks in Chennai',
    'CHRO at Infosys in Bangalore',
    'Recruiter at Wipro in Hyderabad',
  ];

  const badgeCfg = (c: Contact['confidence']) => {
    if (c === 'high')   return { label: 'HIGH MATCH',    icon: ShieldCheck,  cls: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' };
    if (c === 'medium') return { label: 'PARTIAL MATCH', icon: ShieldAlert,  cls: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
    return               { label: 'LOW MATCH',           icon: Shield,       cls: 'text-muted border-hairline bg-surface-soft/40' };
  };

  const phaseLogColor = (n: number) => {
    const colors: Record<number, string> = { 1: 'text-emerald-400', 2: 'text-[#4fa3e0]', 3: 'text-amber-400', 4: 'text-rose-400', 5: 'text-purple-400' };
    return colors[n] || 'text-body/60';
  };

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <div className="flex-1 flex flex-col h-screen overflow-hidden">

        {/* Header */}
        <div className="relative w-full h-14 bg-black flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/50 to-transparent" />
          <div className="absolute inset-0 flex items-center px-6 gap-3">
            <ScanSearch className="h-4.5 w-4.5 text-m-blue-light" />
            <div>
              <h1 className="text-xs font-display font-bold text-white uppercase tracking-wider">Deep Search Agent</h1>
              <span className="text-[8.5px] text-muted font-mono">5-PHASE CONTACT INTELLIGENCE PIPELINE · COMPANY SITE → LINKEDIN → PRESS → DIRECTORIES → EMAIL SYNTHESIS</span>
            </div>
            <div className="ml-auto flex items-center gap-2 bg-m-blue-light/10 border border-m-blue-light/20 px-2.5 py-1">
              <div className={`h-1.5 w-1.5 rounded-full ${loading ? 'bg-amber-400 animate-ping' : isDone ? 'bg-emerald-400' : 'bg-muted'}`} />
              <span className="text-[8.5px] text-m-blue-light font-bold uppercase tracking-widest">
                {loading ? 'Pipeline Running' : isDone ? `Done · ${contacts.length} found` : 'Ready'}
              </span>
            </div>
          </div>
        </div>
        <div className="m-stripe w-full flex-shrink-0" />

        {/* Body */}
        <div className="flex-1 flex overflow-hidden min-h-0">

          {/* ─ Left: Query + Phases */}
          <div className="w-[310px] border-r border-hairline flex flex-col bg-surface-soft/20 flex-shrink-0 overflow-y-auto">
            <div className="p-4 space-y-4">

              {/* Query form */}
              <form onSubmit={handleSearch} className="space-y-2">
                <label className="block text-[8.5px] font-bold text-muted uppercase tracking-widest">Target Person Query</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted" />
                  <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="e.g. HR Manager at Google in Tamil Nadu"
                    className="w-full bg-surface-card border border-hairline pl-8 pr-2.5 py-2.5 text-[10px] text-white font-mono focus:outline-none focus:border-white"
                    style={{ borderRadius: '0px' }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-white text-black text-[9px] font-bold uppercase tracking-widest hover:bg-white/90 transition-colors disabled:opacity-50 cursor-pointer"
                  style={{ borderRadius: '0px' }}
                >
                  {loading
                    ? <><Loader2 className="h-3 w-3 animate-spin" />Running Pipeline...</>
                    : <><Zap className="h-3 w-3" />Launch Deep Search</>}
                </button>
              </form>

              {/* Parsed breakdown */}
              {parsedQuery && (
                <div className="bg-surface-card border border-m-blue-light/20 p-2.5 space-y-1.5">
                  <span className="text-[8px] font-bold text-m-blue-light uppercase tracking-widest">Query Parsed</span>
                  {[['ROLE', parsedQuery.role], ['COMPANY', parsedQuery.company], ['LOCATION', parsedQuery.location]].map(([k, v]) => (
                    <div key={k} className="flex justify-between font-mono text-[9px]">
                      <span className="text-muted">{k}</span>
                      <span className={v ? 'text-white font-bold' : 'text-muted/40 italic'}>{v || '—'}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Phase tracker */}
              <div className="space-y-1.5">
                <span className="text-[8.5px] font-bold text-muted uppercase tracking-widest">Pipeline Phases</span>
                {phases.map(ph => {
                  const Icon = ph.icon;
                  return (
                    <div
                      key={ph.n}
                      className={`flex items-center gap-2.5 px-2.5 py-2 border transition-all ${
                        ph.status === 'running' ? 'border-white/40 bg-white/5' :
                        ph.status === 'done'    ? 'border-hairline/30 opacity-60' :
                                                  'border-hairline/20 opacity-30'
                      }`}
                      style={{ borderRadius: '0px' }}
                    >
                      <div
                        className="h-5 w-5 flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: ph.status !== 'idle' ? `${ph.color}20` : 'transparent', border: `1px solid ${ph.status !== 'idle' ? ph.color + '40' : '#374151'}` }}
                      >
                        {ph.status === 'running' ? (
                          <Loader2 className="h-2.5 w-2.5 animate-spin" style={{ color: ph.color }} />
                        ) : ph.status === 'done' ? (
                          <CheckCircle2 className="h-2.5 w-2.5" style={{ color: ph.color }} />
                        ) : (
                          <Icon className="h-2.5 w-2.5 text-muted/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[8px] font-bold uppercase tracking-wider" style={{ color: ph.status !== 'idle' ? ph.color : '#4b5563' }}>
                          Phase {ph.n}
                        </div>
                        <div className="text-[7.5px] text-muted truncate">{ph.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Examples */}
              <div className="border-t border-hairline pt-3 space-y-1.5">
                <span className="text-[8.5px] font-bold text-muted uppercase tracking-widest">Examples</span>
                {examples.map(p => (
                  <button
                    key={p}
                    onClick={() => setQuery(p)}
                    className="w-full text-left px-2 py-1.5 bg-surface-soft/50 border border-hairline/50 hover:border-white text-[9px] text-muted hover:text-white font-mono transition-colors cursor-pointer"
                    style={{ borderRadius: '0px' }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ─ Center: Terminal */}
          <div className="w-[290px] border-r border-hairline flex flex-col bg-canvas flex-shrink-0">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-hairline/40">
              <Terminal className="h-3 w-3 text-muted" />
              <span className="text-[8px] font-bold text-muted uppercase tracking-widest">Agent Log</span>
              {loading && <Loader2 className="h-2.5 w-2.5 text-m-blue-light animate-spin ml-auto" />}
              {isDone && !loading && <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400 ml-auto" />}
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 font-mono text-[8px] min-h-0">
              {logs.length === 0 ? (
                <span className="text-muted/40 italic">Waiting for agent to start...</span>
              ) : (
                logs.map((l, i) => (
                  <div key={i} className="leading-relaxed flex gap-1.5">
                    <span
                      className="flex-shrink-0 text-[7px] font-bold px-1 py-0.5 self-start mt-0.5"
                      style={{
                        color: PHASE_META[l.phase - 1]?.color || '#64748b',
                        border: `1px solid ${PHASE_META[l.phase - 1]?.color || '#374151'}40`,
                        backgroundColor: `${PHASE_META[l.phase - 1]?.color || '#374151'}15`,
                      }}
                    >
                      P{l.phase}
                    </span>
                    <span className={phaseLogColor(l.phase)}>{l.msg}</span>
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>
          </div>

          {/* ─ Right: Results */}
          <div className="flex-1 overflow-y-auto p-4 min-h-0">

            {error && (
              <div className="bg-m-red/5 border border-m-red/20 p-3 flex items-start gap-2 mb-4">
                <XCircle className="h-4 w-4 text-m-red mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[8.5px] font-bold text-m-red uppercase tracking-wider block">Error</span>
                  <p className="text-[10px] text-white font-mono mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Empty state */}
            {!loading && contacts.length === 0 && !error && logs.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center opacity-50 space-y-3">
                <ScanSearch className="h-10 w-10 text-muted" />
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider">5-Phase Contact Pipeline</p>
                  <p className="text-[9px] text-muted/60 font-mono mt-1">
                    Company website → LinkedIn profiles → Press/media<br />
                    → Indian directories → Email pattern synthesis
                  </p>
                </div>
              </div>
            )}

            {/* Skeleton while loading, no results yet */}
            {loading && contacts.length === 0 && (
              <div className="space-y-3">
                {[1, 2].map(i => (
                  <div key={i} className="bg-surface-card border border-hairline p-3 animate-pulse space-y-2">
                    <div className="h-2.5 w-3/4 bg-surface-soft" />
                    <div className="h-2 w-1/2 bg-surface-soft" />
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <div className="h-8 bg-surface-soft" />
                      <div className="h-8 bg-surface-soft" />
                      <div className="h-8 bg-surface-soft" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Contact cards */}
            {contacts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[8.5px] font-bold text-muted uppercase tracking-widest">
                    {contacts.length} contact(s) found
                    {loading && <span className="text-m-blue-light animate-pulse ml-1">· pipeline running...</span>}
                    {isDone && <span className="text-emerald-400 ml-1">· complete</span>}
                  </span>
                  <div className="flex gap-2 text-[8px] font-mono">
                    <span className="text-emerald-400">{contacts.filter(c => c.confidence === 'high').length} high</span>
                    <span className="text-amber-400">{contacts.filter(c => c.confidence === 'medium').length} med</span>
                    <span className="text-muted">{contacts.filter(c => c.confidence === 'low').length} low</span>
                  </div>
                </div>

                {contacts.map((c, i) => {
                  const badge = badgeCfg(c.confidence);
                  const BadgeIcon = badge.icon;
                  const isExpanded = expandedIdx === i;
                  const srcColor = SOURCE_COLORS[c.source] || '#64748b';

                  return (
                    <div
                      key={`${c.url}-${i}`}
                      className={`bg-surface-card border transition-all ${
                        c.confidence === 'high'   ? 'border-emerald-500/30' :
                        c.confidence === 'medium' ? 'border-amber-500/20' : 'border-hairline'
                      }`}
                      style={{ borderRadius: '0px' }}
                    >
                      <div className="p-3 space-y-2.5">
                        {/* Header */}
                        <div className="flex items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                              <span
                                className="text-[7.5px] font-bold px-1.5 py-0.5 uppercase tracking-wider flex-shrink-0"
                                style={{ color: srcColor, border: `1px solid ${srcColor}40`, backgroundColor: `${srcColor}15` }}
                              >
                                {c.source}
                              </span>
                              <span className="text-[7.5px] text-muted/50 font-mono">Phase {c.phase}</span>
                              {c.synthesized && (
                                <span className="text-[7.5px] font-bold text-purple-400 border border-purple-500/30 bg-purple-500/10 px-1.5 py-0.5">EMAIL SYNTHESIZED</span>
                              )}
                            </div>
                            <h3 className="text-[10px] font-bold text-white uppercase tracking-wide truncate">{c.headline || c.url}</h3>
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[8.5px] text-m-blue-light font-mono hover:underline flex items-center gap-1 truncate"
                            >
                              <ExternalLink className="h-2 w-2 flex-shrink-0" />
                              {c.url}
                            </a>
                          </div>
                          <span className={`flex-shrink-0 flex items-center gap-1 text-[7.5px] px-1.5 py-0.5 border font-bold uppercase ${badge.cls}`}>
                            <BadgeIcon className="h-2.5 w-2.5" />{badge.label}
                          </span>
                        </div>

                        {/* Contact fields */}
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { label: 'NAME',  value: c.name,  key: `name-${i}`,  Icon: User  },
                            { label: 'EMAIL', value: c.email, key: `email-${i}`, Icon: Mail  },
                            { label: 'PHONE', value: c.phone, key: `phone-${i}`, Icon: Phone },
                          ].map(({ label, value, key, Icon }) => (
                            <div
                              key={label}
                              className={`p-2 border space-y-0.5 ${value ? 'bg-surface-soft border-hairline' : 'bg-canvas/20 border-hairline/15 opacity-30'}`}
                            >
                              <div className="flex items-center gap-1">
                                <Icon className="h-2.5 w-2.5 text-muted" />
                                <span className="text-[7px] font-bold text-muted uppercase tracking-widest">{label}</span>
                              </div>
                              {value ? (
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] text-white font-bold font-mono truncate flex-1">{value}</span>
                                  <button onClick={() => copy(value, key)} className="flex-shrink-0 text-muted hover:text-white cursor-pointer">
                                    {copiedField === key ? <CheckCheck className="h-2.5 w-2.5 text-emerald-400" /> : <Copy className="h-2.5 w-2.5" />}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[8px] text-muted/40 italic">—</span>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Synthesized email options */}
                        {c.synthesized && c.allEmails.length > 1 && (
                          <div className="space-y-1">
                            <span className="text-[7.5px] font-bold text-purple-400 uppercase tracking-widest">Synthesized email variants (verify before use):</span>
                            <div className="flex flex-wrap gap-1">
                              {c.allEmails.map(email => (
                                <button
                                  key={email}
                                  onClick={() => copy(email, email)}
                                  className="px-1.5 py-0.5 bg-purple-500/10 border border-purple-500/20 text-[8.5px] text-purple-300 font-mono hover:bg-purple-500/20 transition-colors cursor-pointer"
                                >
                                  {email}
                                  {copiedField === email && <CheckCheck className="inline h-2.5 w-2.5 text-emerald-400 ml-1" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Extra confirmed emails */}
                        {!c.synthesized && c.allEmails.length > 1 && (
                          <div className="flex flex-wrap gap-1">
                            {c.allEmails.slice(1).map(email => (
                              <button
                                key={email}
                                onClick={() => copy(email, email)}
                                className="px-1.5 py-0.5 bg-surface-soft border border-hairline text-[8.5px] text-white font-mono hover:border-white transition-colors cursor-pointer"
                              >
                                {email}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Synthesized notice */}
                        {c.synthesized && (
                          <div className="flex items-center gap-1.5 text-[8px] text-purple-400/70 font-mono">
                            <AlertCircle className="h-2.5 w-2.5" />
                            These emails are pattern-guessed. Verify with mail validator before sending.
                          </div>
                        )}

                        {/* Raw snippet toggle */}
                        <button
                          onClick={() => setExpandedIdx(isExpanded ? null : i)}
                          className="w-full flex items-center justify-between px-2 py-1 border border-hairline/40 hover:border-muted text-[8px] font-bold uppercase tracking-widest text-muted/60 hover:text-white transition-colors cursor-pointer"
                          style={{ borderRadius: '0px' }}
                        >
                          <span>Raw Scraped Content</span>
                          {isExpanded ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="px-3 pb-3">
                          <pre className="bg-canvas border border-hairline p-2.5 font-mono text-[8px] text-body/70 leading-relaxed whitespace-pre-wrap select-text max-h-40 overflow-y-auto">
                            {c.snippet || 'No content.'}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
