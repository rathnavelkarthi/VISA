'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { VCMSDB, VisaCase } from '@/lib/db';
import { ClipboardList, CheckCircle2, AlertCircle, FileSpreadsheet, XCircle, Search } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const [role, setRole] = useState('visa_officer');
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [filterCountry, setFilterCountry] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    // Read simulation role from localStorage if available
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    setCases(VCMSDB.getCases());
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
    <div className="flex bg-slate-950 min-h-screen text-slate-100 font-sans">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 p-8 overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Visa Case Operations Dashboard
            </h1>
            <p className="text-slate-400 mt-1">
              Internal Case Management & Document Intelligence Pipeline
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-sm text-slate-400 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Simulation Mode: <span className="font-semibold text-slate-100 uppercase text-xs">{role.replace('_', ' ')}</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          {/* Total Cases */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 relative overflow-hidden group hover:border-slate-700 transition duration-300">
            <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-600/5 rounded-full blur-xl translate-x-4 -translate-y-4"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Cases</span>
              <ClipboardList className="h-5 w-5 text-indigo-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{totalCount}</div>
            <p className="text-slate-500 text-xs mt-2">All registered visa files</p>
          </div>

          {/* Active Cases */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 relative overflow-hidden group hover:border-slate-700 transition duration-300">
            <div className="absolute top-0 right-0 w-16 h-16 bg-cyan-600/5 rounded-full blur-xl translate-x-4 -translate-y-4"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Cases</span>
              <FileSpreadsheet className="h-5 w-5 text-cyan-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{activeCount}</div>
            <p className="text-slate-500 text-xs mt-2">Currently in processing pipeline</p>
          </div>

          {/* Pending Documents */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 relative overflow-hidden group hover:border-slate-700 transition duration-300">
            <div className="absolute top-0 right-0 w-16 h-16 bg-amber-600/5 rounded-full blur-xl translate-x-4 -translate-y-4"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Pending Docs</span>
              <AlertCircle className="h-5 w-5 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{pendingDocsCount}</div>
            <p className="text-slate-500 text-xs mt-2">Awaiting applicant documents</p>
          </div>

          {/* Approved Cases */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 relative overflow-hidden group hover:border-slate-700 transition duration-300">
            <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-600/5 rounded-full blur-xl translate-x-4 -translate-y-4"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Approved</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{approvedCount}</div>
            <p className="text-slate-500 text-xs mt-2">Successful embassy outcomes</p>
          </div>

          {/* Rejected Cases */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 relative overflow-hidden group hover:border-slate-700 transition duration-300">
            <div className="absolute top-0 right-0 w-16 h-16 bg-rose-600/5 rounded-full blur-xl translate-x-4 -translate-y-4"></div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Rejected</span>
              <XCircle className="h-5 w-5 text-rose-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{rejectedCount}</div>
            <p className="text-slate-500 text-xs mt-2">Exited with refusals</p>
          </div>
        </div>

        {/* Filters & Cases Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-800 bg-slate-900/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              Recent Application Cases
              <span className="text-xs text-slate-500 font-normal">({filteredCases.length} total)</span>
            </h2>

            {/* Filter controls */}
            <div className="flex flex-wrap gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Country</label>
                <select
                  value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-350 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-350 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/45 text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-slate-800">
                  <th className="py-4 px-6">Case ID</th>
                  <th className="py-4 px-6">Country</th>
                  <th className="py-4 px-6">Visa Type</th>
                  <th className="py-4 px-6">Assigned Officer</th>
                  <th className="py-4 px-6">Travel Date</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {filteredCases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-550">
                      No matching visa cases found.
                    </td>
                  </tr>
                ) : (
                  filteredCases.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-850/30 transition duration-150">
                      <td className="py-4 px-6 font-mono font-medium text-slate-200">
                        #{c.id.substring(0, 8).toUpperCase()}
                      </td>
                      <td className="py-4 px-6 text-slate-300">{c.country}</td>
                      <td className="py-4 px-6 text-slate-400 text-xs">{c.visa_type}</td>
                      <td className="py-4 px-6 text-slate-300">
                        {c.assigned_user === 'u1' ? 'Priya Kumar' : 'Unassigned'}
                      </td>
                      <td className="py-4 px-6 text-slate-400 text-xs">{c.travel_date}</td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                            c.status === 'Approved'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : c.status === 'Rejected'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : c.status === 'Under Review'
                              ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          href={`/cases/${c.id}`}
                          className="inline-flex items-center justify-center px-3 py-1.5 border border-slate-750 text-xs font-medium rounded-lg text-slate-300 bg-slate-800 hover:bg-slate-750 hover:text-white transition duration-200"
                        >
                          View Case
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
