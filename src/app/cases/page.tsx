'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { VCMSDB, VisaCase, Applicant, User } from '@/lib/db';
import { FolderPlus, Search, FileText, CheckCircle2, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function Cases() {
  const [role, setRole] = useState('visa_officer');
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [applicantId, setApplicantId] = useState('');
  const [country, setCountry] = useState('Australia');
  const [visaType, setVisaType] = useState('Tourist');
  const [assignedUser, setAssignedUser] = useState('');
  const [travelDate, setTravelDate] = useState('');

  useEffect(() => {
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    setCases(VCMSDB.getCases());
    setApplicants(VCMSDB.getApplicants());
    setUsers(VCMSDB.getUsers());

    // Auto-select first applicant if available
    const apps = VCMSDB.getApplicants();
    if (apps.length > 0) setApplicantId(apps[0].id);
    const usrs = VCMSDB.getUsers();
    if (usrs.length > 0) setAssignedUser(usrs[0].id);
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantId || !country || !visaType || !travelDate) return;

    VCMSDB.addCase({
      applicant_id: applicantId,
      country,
      visa_type: visaType,
      assigned_user: assignedUser || null,
      travel_date: travelDate,
    });

    setTravelDate('');
    setShowModal(false);
    setCases(VCMSDB.getCases());
  };

  const getChecklistPercentage = (caseId: string) => {
    const items = VCMSDB.getChecklistItems(caseId);
    if (items.length === 0) return 0;
    const completed = items.filter((i) => ['Approved', 'Uploaded', 'Under Review'].includes(i.status)).length;
    return Math.round((completed / items.length) * 100);
  };

  const getApplicantName = (applicantId: string) => {
    const app = applicants.find((a) => a.id === applicantId);
    return app ? app.name : 'Unknown Applicant';
  };

  const getOfficerName = (userId: string | null) => {
    if (!userId) return 'Unassigned';
    const usr = users.find((u) => u.id === userId);
    return usr ? usr.name : 'Unassigned';
  };

  const filteredCases = cases.filter((c) => {
    const applicantName = getApplicantName(c.applicant_id).toLowerCase();
    const query = search.toLowerCase();
    return (
      applicantName.includes(query) ||
      c.country.toLowerCase().includes(query) ||
      c.status.toLowerCase().includes(query) ||
      c.id.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex bg-slate-950 min-h-screen text-slate-100 font-sans">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 p-8 overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Visa Cases Pipeline
            </h1>
            <p className="text-slate-400 mt-1">
              Document collection, checklists auditing, and tracking dashboard
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition shadow-lg shadow-indigo-600/20"
          >
            <FolderPlus className="h-4 w-4" />
            Open Visa Case
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by applicant name, country, status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Case List Grid */}
        <div className="grid grid-cols-1 gap-4">
          {filteredCases.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-500">
              No matching visa cases registered in the system.
            </div>
          ) : (
            filteredCases.map((c) => {
              const pct = getChecklistPercentage(c.id);
              return (
                <div
                  key={c.id}
                  className="bg-slate-900 border border-slate-800/80 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-700 transition duration-200 group"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-500 font-bold">
                          #{c.id.substring(0, 8).toUpperCase()}
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-700"></span>
                        <span className="text-sm font-semibold text-slate-200">
                          {getApplicantName(c.applicant_id)}
                        </span>
                      </div>
                      <div className="text-slate-400 font-semibold text-base mt-1">
                        {c.country} — <span className="text-xs text-slate-500">{c.visa_type}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                        <div>
                          Assigned: <span className="text-slate-350 font-medium">{getOfficerName(c.assigned_user)}</span>
                        </div>
                        <span className="h-1 w-1 rounded-full bg-slate-800"></span>
                        <div>
                          Travel: <span className="text-slate-350 font-medium">{c.travel_date}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Progress and status */}
                  <div className="flex items-center gap-8 self-end md:self-center">
                    <div className="w-48">
                      <div className="flex justify-between items-center text-xs mb-1.5">
                        <span className="text-slate-500">Checklist Completion</span>
                        <span className="text-indigo-400 font-semibold">{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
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

                      <Link
                        href={`/cases/${c.id}`}
                        className="p-2 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 transition duration-200"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal dialog */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-250">
              <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <FolderPlus className="h-5 w-5 text-indigo-400" />
                  Initiate Visa Application Case
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-500 hover:text-slate-200 text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateCase} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Applicant *</label>
                  <select
                    required
                    value={applicantId}
                    onChange={(e) => setApplicantId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    {applicants.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.passport_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Visa Country *</label>
                    <select
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Australia">Australia</option>
                      <option value="Canada">Canada</option>
                      <option value="UK">United Kingdom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Visa Type *</label>
                    <select
                      required
                      value={visaType}
                      onChange={(e) => setVisaType(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Tourist">Tourist Visa</option>
                      <option value="Visitor">Visitor Visa</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Assign Officer</label>
                    <select
                      value={assignedUser}
                      onChange={(e) => setAssignedUser(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Expected Travel Date *</label>
                    <input
                      type="date"
                      required
                      value={travelDate}
                      onChange={(e) => setTravelDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-slate-800 rounded text-sm text-slate-400 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-semibold transition"
                  >
                    Open Case
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
