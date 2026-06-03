'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { VCMSDB, Applicant } from '@/lib/db';
import { UserPlus, Search, User, Globe, Calendar, Smartphone, Mail } from 'lucide-react';

export default function Applicants() {
  const [role, setRole] = useState('visa_officer');
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [passport, setPassport] = useState('');
  const [dob, setDob] = useState('');
  const [nationality, setNationality] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    setApplicants(VCMSDB.getApplicants());
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleCreateApplicant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !passport || !dob || !nationality) return;

    VCMSDB.addApplicant({
      name,
      passport_number: passport,
      dob,
      nationality,
      phone,
      email,
      address,
    });

    // Reset and reload
    setName('');
    setPassport('');
    setDob('');
    setNationality('');
    setPhone('');
    setEmail('');
    setAddress('');
    setShowModal(false);
    setApplicants(VCMSDB.getApplicants());
  };

  const filteredApplicants = applicants.filter((a) => {
    const query = search.toLowerCase();
    return (
      a.name.toLowerCase().includes(query) ||
      a.passport_number.toLowerCase().includes(query) ||
      a.email.toLowerCase().includes(query) ||
      a.phone.includes(query)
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
              Applicant Registry
            </h1>
            <p className="text-slate-400 mt-1">
              Registered global travelers and identity metadata profiles
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition shadow-lg shadow-indigo-600/20"
          >
            <UserPlus className="h-4 w-4" />
            Register Applicant
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, passport, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/45 text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-slate-800">
                  <th className="py-4 px-6">Full Name</th>
                  <th className="py-4 px-6">Passport Number</th>
                  <th className="py-4 px-6">Date of Birth</th>
                  <th className="py-4 px-6">Nationality</th>
                  <th className="py-4 px-6">Contact info</th>
                  <th className="py-4 px-6">Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {filteredApplicants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-550">
                      No matching applicants registered.
                    </td>
                  </tr>
                ) : (
                  filteredApplicants.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-850/30 transition duration-150">
                      <td className="py-4 px-6 font-medium text-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold">
                            {a.name.charAt(0)}
                          </div>
                          <div>
                            <div className="text-slate-200 font-semibold">{a.name}</div>
                            <div className="text-slate-500 text-[11px] font-mono">ID: {a.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono font-medium text-indigo-300">
                        {a.passport_number}
                      </td>
                      <td className="py-4 px-6 text-slate-400">{a.dob}</td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 text-slate-300 text-xs border border-slate-800">
                          {a.nationality}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-400 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            <Smartphone className="h-3 w-3 text-slate-500" />
                            <span>{a.phone}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-slate-500" />
                            <span>{a.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-450 text-xs max-w-xs truncate">
                        {a.address}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal dialog */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-250">
              <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-indigo-400" />
                  Register Applicant Profile
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-500 hover:text-slate-200 text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateApplicant} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Priyadharshini Kumar"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Passport Number *</label>
                    <input
                      type="text"
                      required
                      value={passport}
                      onChange={(e) => setPassport(e.target.value)}
                      placeholder="e.g. Z9999999"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nationality *</label>
                    <input
                      type="text"
                      required
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder="e.g. Indian"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Phone Number</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="priya@gmail.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Current Address</label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Residential address details"
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
                  />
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
                    Save Profile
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
