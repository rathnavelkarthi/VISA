'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import type { VisaCase } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { ClipboardList, CheckCircle2, AlertCircle, FileSpreadsheet, XCircle } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const [role, setRole] = useState('visa_officer');
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [filterCountry, setFilterCountry] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    const checkSession = async () => {
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          window.location.href = '/login';
          return;
        }
      }
      const savedRole = localStorage.getItem('vcms_sim_role');
      if (savedRole) setRole(savedRole);

      fetch('/api/cases').then(r => r.json()).then(({ cases }) => setCases(cases || [])).catch(() => setCases([]));
    };

    checkSession();
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const countries = ['All', ...new Set(cases.map((c) => c.country))];
  const statuses = ['All', 'Documentation Pending', 'Under Review', 'Ready for Submission', 'Submitted', 'Approved', 'Rejected', 'Closed'];

  const filteredCases = cases.filter((c) => {
    const matchCountry = filterCountry === 'All' || c.country === filterCountry;
    const matchStatus = filterStatus === 'All' || c.status === filterStatus;
    return matchCountry && matchStatus;
  });

  const totalCount = cases.length;
  const activeCount = cases.filter((c) => ['Documentation Pending', 'Under Review', 'Ready for Submission', 'Submitted'].includes(c.status)).length;
  const pendingDocsCount = cases.filter((c) => c.status === 'Documentation Pending').length;
  const approvedCount = cases.filter((c) => c.status === 'Approved').length;
  const rejectedCount = cases.filter((c) => c.status === 'Rejected').length;

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 flex flex-col min-h-screen lg:h-screen overflow-y-auto">
        {/* Full-bleed abstract digital banner header */}
        <div className="relative w-full h-28 sm:h-32 lg:h-36 bg-surface-soft/60 overflow-hidden flex-shrink-0 border-b border-hairline/60">
          {/* Custom tech pattern instead of racetrack */}
          <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#3c3c3c_1px,transparent_1px)] [background-size:20px_20px]"></div>
          <div className="absolute top-0 right-0 w-[400px] h-full bg-gradient-to-l from-m-blue-dark/5 to-transparent blur-md"></div>
          {/* Overlay gradient for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/40 to-transparent"></div>

          {/* Header Info Overlay */}
          <div className="absolute bottom-3 sm:bottom-4 left-4 sm:left-6 right-4 sm:right-6 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2">
            <div className="min-w-0">
              <span className="label-machined text-[9px] sm:text-[10px] text-m-blue-light tracking-widest block mb-1">EASY VISA GLOBAL</span>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold text-white uppercase tracking-tight leading-none">
                INTERNAL OPERATIONS PIPELINE
              </h1>
              <p className="hidden sm:block text-body-strong font-light text-xs mt-1 max-w-lg uppercase tracking-wider font-mono text-[9px]">
                Case Management, Verification Checklists & OCR Intelligence
              </p>
            </div>

            <div className="self-start sm:self-auto bg-surface-card border border-hairline px-2.5 py-1 sm:px-3 sm:py-1.5 flex items-center gap-2">
              <span className="h-1.5 w-1.5 bg-m-red animate-pulse"></span>
              <span className="text-[9px] font-bold text-white uppercase tracking-widest truncate">
                <span className="hidden sm:inline">SYSTEM: </span>{role.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* The M Signature Tricolor Divider */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Dashboard Content Container */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 max-w-[1440px] w-full mx-auto">

          {/* Metrics Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            
            {/* Total Cases */}
            <div className="bg-surface-card border border-hairline p-4 sm:p-5 lg:p-6 relative overflow-hidden group transition duration-150">
              <div className="flex items-center justify-between mb-4">
                <span className="label-machined text-[10px] text-muted tracking-wider">TOTAL CASES</span>
                <ClipboardList className="h-4 w-4 text-white" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white font-mono">{totalCount}</div>
              <div className="h-1 w-full bg-surface-soft mt-4">
                <div className="h-full bg-white w-full"></div>
              </div>
            </div>

            {/* Active Cases */}
            <div className="bg-surface-card border border-hairline p-4 sm:p-5 lg:p-6 relative overflow-hidden group transition duration-150">
              <div className="flex items-center justify-between mb-4">
                <span className="label-machined text-[10px] text-muted tracking-wider">ACTIVE CASES</span>
                <FileSpreadsheet className="h-4 w-4 text-m-blue-dark" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white font-mono">{activeCount}</div>
              <div className="h-1 w-full bg-surface-soft mt-4">
                <div className="h-full bg-m-blue-dark" style={{ width: `${totalCount ? (activeCount / totalCount) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Pending Documents */}
            <div className="bg-surface-card border border-hairline p-4 sm:p-5 lg:p-6 relative overflow-hidden group transition duration-150">
              <div className="flex items-center justify-between mb-4">
                <span className="label-machined text-[10px] text-muted tracking-wider">PENDING DOCS</span>
                <AlertCircle className="h-4 w-4 text-m-red" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white font-mono">{pendingDocsCount}</div>
              <div className="h-1 w-full bg-surface-soft mt-4">
                <div className="h-full bg-m-red" style={{ width: `${totalCount ? (pendingDocsCount / totalCount) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Approved Cases */}
            <div className="bg-surface-card border border-hairline p-4 sm:p-5 lg:p-6 relative overflow-hidden group transition duration-150">
              <div className="flex items-center justify-between mb-4">
                <span className="label-machined text-[10px] text-muted tracking-wider">APPROVED</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white font-mono">{approvedCount}</div>
              <div className="h-1 w-full bg-surface-soft mt-4">
                <div className="h-full bg-emerald-500" style={{ width: `${totalCount ? (approvedCount / totalCount) * 100 : 0}%` }}></div>
              </div>
            </div>

            {/* Rejected Cases */}
            <div className="bg-surface-card border border-hairline p-4 sm:p-5 lg:p-6 relative overflow-hidden group transition duration-150">
              <div className="flex items-center justify-between mb-4">
                <span className="label-machined text-[10px] text-muted tracking-wider">REJECTED</span>
                <XCircle className="h-4 w-4 text-rose-500" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white font-mono">{rejectedCount}</div>
              <div className="h-1 w-full bg-surface-soft mt-4">
                <div className="h-full bg-rose-500" style={{ width: `${totalCount ? (rejectedCount / totalCount) * 100 : 0}%` }}></div>
              </div>
            </div>

          </div>

          {/* Cases Management Panel */}
          <div className="bg-canvas border border-hairline">
            <div className="p-4 sm:p-6 border-b border-hairline bg-surface-soft flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
              <h2 className="font-display text-base sm:text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
                Recent Application Cases
                <span className="font-mono text-xs text-muted font-normal">({filteredCases.length})</span>
              </h2>

              {/* Telemetry Filter Controls */}
              <div className="flex flex-wrap gap-2 sm:gap-4">
                <div className="flex items-center gap-2 bg-surface-card border border-hairline px-3 py-1.5">
                  <span className="label-machined text-[9px] text-muted">COUNTRY:</span>
                  <select
                    value={filterCountry}
                    onChange={(e) => setFilterCountry(e.target.value)}
                    className="bg-transparent text-white text-xs font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                  >
                    {countries.map((c) => (
                      <option key={c} value={c} className="bg-surface-card text-white">{c}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 bg-surface-card border border-hairline px-3 py-1.5">
                  <span className="label-machined text-[9px] text-muted">STATUS:</span>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-transparent text-white text-xs font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s} className="bg-surface-card text-white">{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Cases Table — desktop / tablet (md+) */}
            <div className="hidden md:block overflow-x-auto table-scroll-x">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-surface-soft/80 text-white text-xs font-bold uppercase tracking-wider border-b border-hairline">
                    <th className="py-4 px-6 font-display">Case ID</th>
                    <th className="py-4 px-6 font-display">Country</th>
                    <th className="py-4 px-6 font-display">Visa Type</th>
                    <th className="py-4 px-6 font-display">Assigned Officer</th>
                    <th className="py-4 px-6 font-display">Travel Date</th>
                    <th className="py-4 px-6 font-display">Status</th>
                    <th className="py-4 px-6 font-display text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {filteredCases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted font-light text-xs uppercase tracking-widest">
                        No active cases match the filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCases.map((c) => (
                      <tr key={c.id} className="hover:bg-surface-soft transition-colors duration-75">
                        <td className="py-4 px-6 font-mono text-xs font-bold text-white">
                          #{c.id.substring(0, 8).toUpperCase()}
                        </td>
                        <td className="py-4 px-6 text-body-strong uppercase font-semibold text-xs tracking-wider">
                          {c.country}
                        </td>
                        <td className="py-4 px-6 text-body text-xs uppercase font-light">
                          {c.visa_type}
                        </td>
                        <td className="py-4 px-6 text-body-strong text-xs">
                          {c.assigned_user === 'u1' ? 'Priya Kumar' : 'Unassigned'}
                        </td>
                        <td className="py-4 px-6 text-body font-mono text-xs">
                          {c.travel_date}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                              c.status === 'Approved'
                                ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                                : c.status === 'Rejected'
                                ? 'bg-rose-500/5 text-rose-400 border-rose-500/20'
                                : c.status === 'Under Review'
                                ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                                : 'bg-amber-500/5 text-amber-400 border-amber-500/20'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Link
                            href={`/cases/${c.id}`}
                            className="inline-flex items-center justify-center px-4 py-2 border border-white text-xs font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          >
                            OPEN FILE
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Cases — mobile cards (<md) */}
            <div className="md:hidden divide-y divide-hairline">
              {filteredCases.length === 0 ? (
                <div className="py-10 text-center text-muted font-light text-xs uppercase tracking-widest">
                  No active cases match the filters.
                </div>
              ) : (
                filteredCases.map((c) => (
                  <Link
                    key={c.id}
                    href={`/cases/${c.id}`}
                    className="block p-4 hover:bg-surface-soft transition-colors active:bg-surface-card"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-white">
                          #{c.id.substring(0, 8).toUpperCase()}
                        </div>
                        <div className="text-body-strong uppercase font-semibold text-sm tracking-wider mt-0.5 truncate">
                          {c.country} · <span className="text-body font-light">{c.visa_type}</span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center px-2 py-1 text-[9px] font-bold uppercase tracking-wider border ${
                          c.status === 'Approved'
                            ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                            : c.status === 'Rejected'
                            ? 'bg-rose-500/5 text-rose-400 border-rose-500/20'
                            : c.status === 'Under Review'
                            ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                            : 'bg-amber-500/5 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted font-mono">
                      <span>{c.assigned_user === 'u1' ? 'Priya Kumar' : 'Unassigned'}</span>
                      <span>{c.travel_date}</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
