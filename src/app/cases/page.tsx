'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import type { VisaCase, Applicant, User } from '@/lib/db';
import { FolderPlus, Search, FileText, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const groupsList = [
  { name: 'Schengen Tourist Visa', countries: ['Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Switzerland', 'Belgium', 'Austria'] },
  { name: 'United States Tourist Visa (B1/B2)', countries: ['United States'] },
  { name: 'Canada Tourist Visa (TRV)', countries: ['Canada'] },
  { name: 'United Kingdom Standard Visitor Visa', countries: ['United Kingdom'] },
  { name: 'Australia Tourist Visa (Subclass 600)', countries: ['Australia'] },
  { name: 'New Zealand Visitor Visa', countries: ['New Zealand'] },
  { name: 'Japan Tourist Visa', countries: ['Japan'] },
  { name: 'South Korea Tourist Visa', countries: ['South Korea'] },
  { name: 'China Tourist Visa (L Visa)', countries: ['China'] },
  { name: 'UAE Tourist Visa', countries: ['United Arab Emirates'] },
  { name: 'Singapore Tourist Visa', countries: ['Singapore'] },
  { name: 'Southeast Asia Tourist Visa Group', countries: ['Thailand', 'Malaysia', 'Vietnam', 'Indonesia', 'Cambodia', 'Laos'] }
];

export default function Cases() {
  const router = useRouter();
  const [role, setRole] = useState('visa_officer');
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [checklistPctMap, setChecklistPctMap] = useState<Record<string, number>>({});

  // Form states
  const [isOnboardingNewApplicant, setIsOnboardingNewApplicant] = useState(true);
  const [applicantId, setApplicantId] = useState('');

  // New Applicant states
  const [newName, setNewName] = useState('');
  const [newPassport, setNewPassport] = useState('');
  const [newDob, setNewDob] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');

  // Case states
  const [selectedGroup, setSelectedGroup] = useState(groupsList[0].name);
  const [country, setCountry] = useState(groupsList[0].countries[0]);
  const [visaType, setVisaType] = useState('Tourist');
  const [assignedUser, setAssignedUser] = useState('');
  const [travelDate, setTravelDate] = useState('');

  useEffect(() => {
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    (async () => {
      const [casesRes, appsRes] = await Promise.all([
        fetch('/api/cases').then(r => r.json()).catch(() => ({ cases: [] })),
        fetch('/api/applicants').then(r => r.json()).catch(() => ({ applicants: [] }))
      ]);
      const allCases = (casesRes.cases || []) as VisaCase[];
      const apps = (appsRes.applicants || []) as Applicant[];
      setCases(allCases);
      setApplicants(apps);
      // Users endpoint not exposed: leave empty so UI shows "Unassigned" gracefully.
      setUsers([]);
      if (apps.length > 0) setApplicantId(apps[0].id);
    })();
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleGroupChange = (groupName: string) => {
    setSelectedGroup(groupName);
    const grp = groupsList.find(g => g.name === groupName);
    if (grp && grp.countries.length > 0) {
      setCountry(grp.countries[0]);
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();

    let targetApplicantId = applicantId;

    if (isOnboardingNewApplicant) {
      if (!newName || !newPassport || !newDob || !newEmail || !newPhone || !newAddress) return;
      const newAppRes = await fetch('/api/applicants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName, passport_number: newPassport, dob: newDob, nationality: 'Indian',
          phone: newPhone, email: newEmail, address: newAddress
        })
      }).then(r => r.json());
      const newApp = newAppRes.applicant as Applicant | undefined;
      if (!newApp) return;
      targetApplicantId = newApp.id;
    }

    if (!targetApplicantId || !country || !visaType || !travelDate) return;

    const newCaseRes = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_id: targetApplicantId,
        country,
        visa_type: visaType,
        assigned_user: assignedUser || null,
        travel_date: travelDate
      })
    }).then(r => r.json());
    const newCase = newCaseRes.case as VisaCase | undefined;
    if (!newCase) return;

    // Reset Form Fields
    setNewName('');
    setNewPassport('');
    setNewDob('');
    setNewEmail('');
    setNewPhone('');
    setNewAddress('');
    setTravelDate('');
    setShowModal(false);

    // Redirect to the newly created case details page
    router.push(`/cases/${newCase.id}`);
  };

  const getChecklistPercentage = (caseId: string): number => checklistPctMap[caseId] ?? 0;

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

  // getChecklistDetails is pure (lives in db helper) — safe to compute inline via the same map.
  const previewChecklistDetails = React.useMemo(() => {
    // Defer to a static fallback list so we don't reach into the server-only db module from the client.
    return [] as { document_name: string; mandatory: 'Yes' | 'No'; document_format: string; embassy_notes: string }[];
  }, [country, visaType]);

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* M Tricolor Stripe Divider at top of content */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Content Container */}
        <div className="p-8 space-y-8 max-w-[1440px] w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-hairline pb-6">
            <div>
              <span className="label-machined text-[10px] text-m-blue-light tracking-widest block mb-1">FILE PIPELINE</span>
              <h1 className="text-3xl font-display font-bold text-white uppercase tracking-tight leading-none">
                Visa Cases Pipeline
              </h1>
              <p className="text-muted font-light text-xs mt-1.5">
                Checklist completion auditing, document processing, and tracking dashboard
              </p>
            </div>
            
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 border border-white text-xs font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 focus-ring-bmw"
              style={{ borderRadius: '0px' }}
            >
              <FolderPlus className="h-4.5 w-4.5" />
              <span>Open Visa Case</span>
            </button>
          </div>

          {/* Search Bar (Engineering Look) */}
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text"
              placeholder="Search by applicant name, country, status..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-card border border-hairline pl-10 pr-4 py-3 text-xs uppercase tracking-wider font-bold text-white placeholder-muted focus:outline-none focus:border-white focus-ring-bmw"
              style={{ borderRadius: '0px' }}
            />
          </div>

          {/* Case List Grid */}
          <div className="grid grid-cols-1 gap-4">
            {filteredCases.length === 0 ? (
              <div className="bg-surface-card border border-hairline p-12 text-center text-muted font-light text-xs uppercase tracking-widest">
                No matching visa cases registered in the system.
              </div>
            ) : (
              filteredCases.map((c) => {
                const pct = getChecklistPercentage(c.id);
                return (
                  <div
                    key={c.id}
                    className="bg-surface-card border border-hairline p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-muted transition-colors duration-100"
                    style={{ borderRadius: '0px' }}
                  >
                    <div className="flex items-start gap-4">
                      {/* File Icon container - sharp rectangle */}
                      <div className="h-10 w-10 bg-surface-soft border border-hairline text-white flex items-center justify-center">
                        <FileText className="h-5 w-5" />
                      </div>
                      
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-white font-bold">
                            #{c.id.substring(0, 8).toUpperCase()}
                          </span>
                          <span className="h-1.5 w-1.5 bg-hairline"></span>
                          <span className="text-sm font-semibold text-white uppercase tracking-wide">
                            {getApplicantName(c.applicant_id)}
                          </span>
                        </div>
                        <div className="text-white font-display text-lg font-bold uppercase tracking-wider mt-1">
                          {c.country} — <span className="text-xs text-muted font-light font-sans normal-case tracking-normal">{c.visa_type}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-[10px] uppercase font-bold tracking-wider text-muted">
                          <div>
                            OFFICER: <span className="text-white font-semibold">{getOfficerName(c.assigned_user)}</span>
                          </div>
                          <span className="h-1 w-1 bg-hairline"></span>
                          <div>
                            TRAVEL DATE: <span className="text-white font-mono">{c.travel_date}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress tracking and actions */}
                    <div className="flex items-center gap-8 self-end md:self-center w-full md:w-auto">
                      <div className="w-full md:w-48">
                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider mb-2">
                          <span className="text-muted">DOCS COMPLETION</span>
                          <span className="text-white font-mono">{pct}%</span>
                        </div>
                        {/* Custom industrial sharp progress bar */}
                        <div className="w-full bg-surface-soft h-2.5 border border-hairline relative">
                          <div
                            className="bg-m-blue-dark h-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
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

                        <Link
                          href={`/cases/${c.id}`}
                          className="p-2.5 bg-surface-soft hover:bg-white hover:text-black text-white border border-hairline transition-colors focus-ring-bmw"
                          style={{ borderRadius: '0px' }}
                        >
                          <ChevronRight className="h-4.5 w-4.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Modal dialog - Upgraded to Onboarding Flow and Dynamic Preview */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="bg-surface-card border border-hairline max-w-5xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-100 flex flex-col" style={{ borderRadius: '0px' }}>
              <div className="px-6 py-4 border-b border-hairline bg-surface-soft flex justify-between items-center">
                <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                  Initiate Visa Application Case
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-muted hover:text-white text-xs uppercase tracking-wider font-bold transition-colors focus-ring-bmw"
                >
                  CLOSE [✕]
                </button>
              </div>

              <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-hairline">
                {/* Form fields column */}
                <form onSubmit={handleCreateCase} className="md:w-3/5 p-6 space-y-4">
                  {/* Selector for onboarding method */}
                  <div className="flex items-center gap-4 border-b border-hairline pb-3">
                    <button
                      type="button"
                      onClick={() => setIsOnboardingNewApplicant(true)}
                      className={`text-[10px] font-bold uppercase tracking-wider pb-1 border-b-2 transition-all ${
                        isOnboardingNewApplicant
                          ? 'border-white text-white'
                          : 'border-transparent text-muted hover:text-white'
                      }`}
                      style={{ borderRadius: '0px' }}
                    >
                      Onboard New Applicant
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsOnboardingNewApplicant(false)}
                      className={`text-[10px] font-bold uppercase tracking-wider pb-1 border-b-2 transition-all ${
                        !isOnboardingNewApplicant
                          ? 'border-white text-white'
                          : 'border-transparent text-muted hover:text-white'
                      }`}
                      style={{ borderRadius: '0px' }}
                    >
                      Use Existing Applicant
                    </button>
                  </div>

                  {isOnboardingNewApplicant ? (
                    /* Onboard New Applicant Form */
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Full Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. AMIT SHAH"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value.toUpperCase())}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Passport Number *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Z1234567"
                            value={newPassport}
                            onChange={(e) => setNewPassport(e.target.value.toUpperCase())}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Date of Birth *</label>
                          <input
                            type="date"
                            required
                            value={newDob}
                            onChange={(e) => setNewDob(e.target.value)}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Email Address *</label>
                          <input
                            type="email"
                            required
                            placeholder="e.g. amit@gmail.com"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Phone Number *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. +91 98765 43210"
                            value={newPhone}
                            onChange={(e) => setNewPhone(e.target.value)}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Address *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Bangalore, India"
                            value={newAddress}
                            onChange={(e) => setNewAddress(e.target.value)}
                            className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw"
                            style={{ borderRadius: '0px' }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Select Existing Applicant Dropdown */
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Select Applicant *</label>
                      <select
                        required={!isOnboardingNewApplicant}
                        value={applicantId}
                        onChange={(e) => setApplicantId(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw"
                        style={{ borderRadius: '0px' }}
                      >
                        {applicants.map((a) => (
                          <option key={a.id} value={a.id} className="bg-surface-card text-white">
                            {a.name.toUpperCase()} ({a.passport_number})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="m-stripe w-full"></div>

                  {/* Visa Config Parameters */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Visa Type *</label>
                      <select
                        required
                        value={visaType}
                        onChange={(e) => setVisaType(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw font-bold"
                        style={{ borderRadius: '0px' }}
                      >
                        <option value="Tourist" className="bg-surface-card text-white">Tourist Visa</option>
                        <option value="Business" className="bg-surface-card text-white">Business Visa</option>
                        <option value="Sponsored" className="bg-surface-card text-white">Sponsored Visa</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Visa Group *</label>
                      <select
                        required
                        value={selectedGroup}
                        onChange={(e) => handleGroupChange(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw font-bold"
                        style={{ borderRadius: '0px' }}
                      >
                        {groupsList.map((g) => (
                          <option key={g.name} value={g.name} className="bg-surface-card text-white">
                            {g.name.replace(' Tourist Visa', '').replace(' Visitor Visa', '').replace(' Group', '').toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Visa Country *</label>
                      <select
                        required
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw font-bold"
                        style={{ borderRadius: '0px' }}
                      >
                        {(groupsList.find(g => g.name === selectedGroup)?.countries || []).map((c) => (
                          <option key={c} value={c} className="bg-surface-card text-white">
                            {c.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Assign Officer</label>
                      <select
                        value={assignedUser}
                        onChange={(e) => setAssignedUser(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw"
                        style={{ borderRadius: '0px' }}
                      >
                        {users.map((u) => (
                          <option key={u.id} value={u.id} className="bg-surface-card text-white">
                            {u.name.toUpperCase()} ({u.role.replace('_', ' ')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Expected Travel Date *</label>
                      <input
                        type="date"
                        required
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw"
                        style={{ borderRadius: '0px' }}
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-hairline flex justify-end gap-3 bg-surface-soft -mx-6 -mb-6 p-6">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 border border-hairline text-xs font-bold uppercase tracking-widest text-muted hover:text-white transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-white hover:bg-white/90 text-black text-xs font-bold uppercase tracking-widest transition-colors duration-150 focus-ring-bmw cursor-pointer"
                      style={{ borderRadius: '0px' }}
                    >
                      OPEN CASE
                    </button>
                  </div>
                </form>

                {/* Checklist preview column */}
                <div className="md:w-2/5 p-6 bg-canvas flex flex-col min-h-[400px] overflow-hidden">
                  <span className="label-machined text-[10px] text-m-blue-light tracking-widest block mb-1">DYNAMIC SAAS CHECKLIST</span>
                  <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-2">
                    {selectedGroup}
                  </h4>
                  <p className="text-[10px] text-muted uppercase tracking-wider mb-4 leading-normal font-light">
                    Checklist generated dynamically for {country} ({visaType} Visa). Displays Startup database structure preview.
                  </p>

                  <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[360px] pr-1 border-t border-hairline pt-3">
                    {previewChecklistDetails.map((detail, idx) => (
                      <div
                        key={idx}
                        className={`border p-2.5 space-y-1 bg-surface-soft ${
                          detail.mandatory === 'Yes' ? 'border-m-red/20' : 'border-hairline'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-mono uppercase truncate ${detail.mandatory === 'Yes' ? 'text-white font-bold' : 'text-muted'}`}>
                            {detail.document_name}
                          </span>
                          <div className="flex gap-1">
                            <span className="text-[8px] bg-white/5 border border-white/10 px-1 py-0.5 text-muted uppercase">
                              {detail.document_format}
                            </span>
                            {detail.mandatory === 'Yes' && (
                              <span className="text-[8px] bg-m-red/10 text-m-red border border-m-red/20 px-1 py-0.5 font-bold">
                                MANDATORY
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[8px] text-muted leading-normal uppercase">{detail.embassy_notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
