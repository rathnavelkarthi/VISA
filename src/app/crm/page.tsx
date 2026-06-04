'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import type { Applicant, VisaCase } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { Search, UserPlus, FileText, ChevronRight, Mail, Phone, Calendar, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { calculateVisaEligibility, recommendCountries } from '@/lib/validators';


const columns = [
  { id: 'New Lead', name: 'New Lead', color: 'border-white/20 text-muted' },
  { id: 'Contacted', name: 'Contacted', color: 'border-m-blue-light/40 text-m-blue-light' },
  { id: 'Interested', name: 'Interested', color: 'border-m-blue-dark/40 text-m-blue-dark' },
  { id: 'Documents Pending', name: 'Docs Pending', color: 'border-amber-500/40 text-amber-500' },
  { id: 'Processing', name: 'Processing', color: 'border-electric-blue/40 text-electric-blue' },
  { id: 'Approved', name: 'Approved', color: 'border-emerald-500/40 text-emerald-400' },
  { id: 'Rejected', name: 'Rejected', color: 'border-m-red/40 text-m-red' }
] as const;

type LeadStatus = typeof columns[number]['id'];

export default function LeadCRM() {
  const [role, setRole] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('vcms_sim_role') || 'visa_officer';
    }
    return 'visa_officer';
  });
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [cases, setCases] = useState<VisaCase[]>([]);
  const [search, setSearch] = useState('');
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [draggedOverColumnId, setDraggedOverColumnId] = useState<string | null>(null);

  // New Lead Modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [passport, setPassport] = useState('');
  const [dob, setDob] = useState('');
  const [nationality] = useState('Indian');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Eligibility Checker State
  const [showEligibilityModal, setShowEligibilityModal] = useState(false);
  const [selectedLeadForEligibility, setSelectedLeadForEligibility] = useState<Applicant | null>(null);
  const [eligibilityForm, setEligibilityForm] = useState({
    age: 30,
    maritalStatus: 'Single' as 'Single' | 'Married' | 'Divorced' | 'Widowed',
    occupation: 'Salaried' as 'Salaried' | 'Self-Employed' | 'Student' | 'Unemployed' | 'Retired',
    monthlyIncome: 50000,
    travelHistoryCount: 'None' as 'None' | '1-2 Countries' | '3+ Countries',
    targetCountry: 'Australia'
  });


  const reloadAll = async () => {
    const [a, c] = await Promise.all([
      fetch('/api/applicants').then(r => r.json()).catch(() => ({ applicants: [] })),
      fetch('/api/cases').then(r => r.json()).catch(() => ({ cases: [] }))
    ]);
    setApplicants((a.applicants || []) as Applicant[]);
    setCases((c.cases || []) as VisaCase[]);
  };

  useEffect(() => {
    const checkSession = async () => {
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          window.location.href = '/login';
          return;
        }
      }
      setTimeout(reloadAll, 0);
    };

    checkSession();
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleDragStart = (leadId: string) => {
    setDraggedLeadId(leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const moveLeadStatus = async (leadId: string, status: LeadStatus) => {
    // If the status hasn't changed, do nothing
    const leadToUpdate = applicants.find(a => a.id === leadId);
    if (leadToUpdate && leadToUpdate.lead_status === status) {
      return;
    }

    // Save previous state for rollback in case of API failure
    const originalApplicants = [...applicants];

    // Optimistically update local state immediately
    setApplicants(prev =>
      prev.map(a => (a.id === leadId ? { ...a, lead_status: status } : a))
    );

    try {
      const response = await fetch('/api/applicants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leadId, lead_status: status })
      });
      
      if (!response.ok) {
        throw new Error('API error during lead status update');
      }

      // Refresh in background to sync any side-effects
      await reloadAll();
    } catch (error) {
      console.error('Failed to move lead status:', error);
      // Rollback to original state on failure
      setApplicants(originalApplicants);
    }
  };

  const handleDrop = async (status: LeadStatus) => {
    if (!draggedLeadId) return;

    const targetLeadId = draggedLeadId;
    
    // Clear drag-related state immediately for smooth UI feedback
    setDraggedLeadId(null);
    setDraggedOverColumnId(null);

    await moveLeadStatus(targetLeadId, status);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !passport || !dob) return;

    await fetch('/api/applicants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, passport_number: passport, dob, nationality, phone, email, address,
        lead_status: 'New Lead'
      })
    }).catch(() => null);

    setName(''); setPassport(''); setDob(''); setPhone(''); setEmail(''); setAddress('');
    setShowModal(false);
    await reloadAll();
  };

  const openEligibilityModal = (lead: Applicant) => {
    setSelectedLeadForEligibility(lead);
    
    // Find if they have an active case
    const leadCases = cases.filter(c => c.applicant_id === lead.id);
    const targetCountry = leadCases.length > 0 ? leadCases[0].country : 'Australia';

    setEligibilityForm({
      age: lead.age || 30,
      maritalStatus: lead.marital_status || 'Single',
      occupation: lead.occupation || 'Salaried',
      monthlyIncome: lead.monthly_income || 50000,
      travelHistoryCount: lead.travel_history_count || 'None',
      targetCountry: targetCountry
    });
    setShowEligibilityModal(true);
  };

  const handleSaveEligibility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadForEligibility) return;

    await fetch('/api/applicants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: selectedLeadForEligibility.id,
        age: eligibilityForm.age,
        marital_status: eligibilityForm.maritalStatus,
        occupation: eligibilityForm.occupation,
        monthly_income: eligibilityForm.monthlyIncome,
        travel_history_count: eligibilityForm.travelHistoryCount
      })
    }).catch(() => null);

    await reloadAll();
    setShowEligibilityModal(false);
    setSelectedLeadForEligibility(null);
  };


  const filteredApplicants = applicants.filter(a => {
    const query = search.toLowerCase();
    return (
      a.name.toLowerCase().includes(query) ||
      a.passport_number.toLowerCase().includes(query) ||
      (a.email && a.email.toLowerCase().includes(query))
    );
  });

  const getApplicantCases = (applicantId: string) => {
    return cases.filter(c => c.applicant_id === applicantId);
  };

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* M Tricolor Stripe Divider at top of content */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Header Block */}
        <div className="px-8 py-6 border-b border-hairline bg-surface-soft/40 flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0">
          <div>
            <span className="label-machined text-[10px] text-m-blue-light tracking-widest block mb-1">SALES & PIPELINE CONSOLE</span>
            <h1 className="text-2xl font-display font-bold text-white uppercase tracking-tight leading-none">
              LEAD CRM WORKSPACE
            </h1>
            <p className="text-muted font-light text-[10.5px] mt-1.5 uppercase tracking-wide">
              Track prospects, manage onboarding stages, and synchronize case status pipelines
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Search Bar */}
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <input
                type="text"
                placeholder="Search leads..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-surface-card border border-hairline pl-9 pr-3 py-2 text-xs uppercase tracking-wider text-white placeholder-muted focus:outline-none focus:border-white focus-ring-bmw"
                style={{ borderRadius: '0px' }}
              />
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 border border-white text-xs font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 focus-ring-bmw cursor-pointer"
              style={{ borderRadius: '0px' }}
            >
              <UserPlus className="h-4 w-4" />
              <span>Register Lead</span>
            </button>
          </div>
        </div>

        {/* Kanban Board Container */}
        <div className="flex-1 overflow-x-auto p-8 flex gap-4 min-h-0 bg-canvas select-none">
          {columns.map(col => {
            const colLeads = filteredApplicants.filter(a => a.lead_status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={handleDragOver}
                onDragEnter={() => setDraggedOverColumnId(col.id)}
                onDragLeave={() => {
                  setDraggedOverColumnId(prev => prev === col.id ? null : prev);
                }}
                onDrop={() => handleDrop(col.id)}
                className={`w-80 flex flex-col bg-surface-soft/40 border transition-all duration-200 ease-out flex-shrink-0 min-h-0 ${
                  draggedOverColumnId === col.id
                    ? 'border-white bg-surface-soft/80 scale-[1.01] shadow-xl shadow-white/5 ring-1 ring-white/10'
                    : 'border-hairline/80'
                }`}
              >
                {/* Column Header */}
                <div className="p-4 border-b border-hairline bg-surface-soft flex items-center justify-between">
                  <h3 className="text-xs font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${col.id === 'New Lead' ? 'bg-white' : col.id === 'Approved' ? 'bg-emerald-500' : col.id === 'Rejected' ? 'bg-m-red' : 'bg-m-blue-light'}`}></span>
                    {col.name}
                  </h3>
                  <span className="text-[10px] font-mono text-muted bg-surface-card px-2 py-0.5 border border-hairline/40">
                    {colLeads.length}
                  </span>
                </div>

                {/* Column Body / Cards List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[300px]">
                  {colLeads.length === 0 ? (
                    <div className="h-full border border-dashed border-hairline/30 flex flex-col items-center justify-center p-6 text-center text-muted/30 text-[9px] uppercase tracking-wider font-light">
                      DRAG CARD HERE
                    </div>
                  ) : (
                    colLeads.map(lead => {
                      const leadCases = getApplicantCases(lead.id);
                      return (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={() => handleDragStart(lead.id)}
                          onDragEnd={() => {
                            setDraggedLeadId(null);
                            setDraggedOverColumnId(null);
                          }}
                          className={`bg-surface-card border p-4 cursor-grab hover:border-muted active:cursor-grabbing transition-all duration-200 relative group ${
                            draggedLeadId === lead.id
                              ? 'border-hairline bg-surface-soft/50 opacity-30'
                              : 'border-hairline'
                          } ${draggedLeadId !== null && draggedLeadId !== lead.id ? 'pointer-events-none' : ''}`}
                          style={{ borderRadius: '0px' }}
                        >
                          {/* Top row */}
                          <div className="flex justify-between items-start gap-2 mb-2">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wide truncate pr-2">
                              {lead.name}
                            </h4>
                            <div className="h-2 w-2 rounded-full flex-shrink-0 group-hover:scale-125 transition-transform duration-100"></div>
                          </div>

                          {/* Details */}
                          <div className="space-y-1.5 text-[9.5px] uppercase font-mono text-muted">
                            <div className="flex items-center gap-1.5">
                              <Mail className="h-3 w-3 text-muted/50" />
                              <span className="truncate max-w-[200px] normal-case text-body">{lead.email || 'NO EMAIL'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3 text-muted/50" />
                              <span className="text-body">{lead.phone || 'NO PHONE'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3 w-3 text-muted/50" />
                              <span className="text-body text-[8.5px]">{new Date(lead.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>

                          {/* AI Eligibility Section */}
                          <div className="mt-3 pt-3 border-t border-hairline/40">
                            {lead.age ? (
                              (() => {
                                const leadCases = getApplicantCases(lead.id);
                                const targetCountry = leadCases.length > 0 ? leadCases[0].country : 'Australia';
                                const el = calculateVisaEligibility({
                                  age: lead.age,
                                  marital_status: lead.marital_status,
                                  occupation: lead.occupation,
                                  monthly_income: lead.monthly_income,
                                  travel_history_count: lead.travel_history_count
                                }, targetCountry);
                                
                                return (
                                  <div className="flex items-center justify-between bg-surface-soft/80 border border-hairline/30 p-2 text-[9px] font-mono">
                                    <div className="flex flex-col">
                                      <span className="text-muted text-[8px] uppercase tracking-wider">ELG ({targetCountry.substring(0, 3).toUpperCase()}):</span>
                                      <span className={`font-bold ${el.probability >= 80 ? 'text-emerald-400' : el.probability >= 60 ? 'text-amber-400' : 'text-m-red'}`}>{el.probability}% PROB</span>
                                    </div>
                                    <button
                                      onClick={() => openEligibilityModal(lead)}
                                      className="text-m-blue-light hover:text-white font-bold transition-colors flex items-center gap-1 uppercase tracking-widest text-[8px] cursor-pointer"
                                    >
                                      <Sparkles className="h-2.5 w-2.5 animate-pulse" />
                                      RE-CHECK
                                    </button>
                                  </div>
                                );
                              })()
                            ) : (
                              <button
                                onClick={() => openEligibilityModal(lead)}
                                className="w-full text-left bg-surface-soft/40 border border-dashed border-hairline/50 p-2 text-[9px] font-mono hover:bg-surface-soft hover:border-hairline transition-colors flex items-center justify-between text-muted hover:text-white cursor-pointer"
                              >
                                <span className="uppercase tracking-wider">AI ELIGIBILITY CHECKER</span>
                                <Sparkles className="h-3 w-3 text-m-blue-light" />
                              </button>
                            )}
                          </div>

                          {/* Mobile Stage Selector */}
                          <div className="mt-3 pt-3 border-t border-hairline/40 lg:hidden">
                            <label className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-1.5 font-mono">
                              STAGE PIPELINE:
                            </label>
                            <select
                              value={lead.lead_status}
                              onChange={(e) => moveLeadStatus(lead.id, e.target.value as LeadStatus)}
                              className="w-full bg-surface-soft border border-hairline px-2 py-1.5 text-[9px] text-white focus:outline-none uppercase tracking-wide font-mono cursor-pointer"
                              style={{ borderRadius: '0px' }}
                            >
                              {columns.map(c => (
                                <option key={c.id} value={c.id}>
                                  MOVE TO: {c.name.toUpperCase()}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Active Case Badge */}
                          {leadCases.length > 0 ? (
                            <div className="mt-3 pt-3 border-t border-hairline/40 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 text-[8.5px] bg-m-blue-dark/10 border border-m-blue-dark/20 text-m-blue-light px-2 py-0.5 font-bold font-mono uppercase">
                                <FileText className="h-2.5 w-2.5" />
                                {leadCases.length} CASE(S)
                              </span>
                              <Link
                                href={`/cases/${leadCases[0].id}`}
                                className="text-[8.5px] text-white hover:text-m-blue-light flex items-center font-bold tracking-widest uppercase transition-colors"
                              >
                                OPEN FILE <ChevronRight className="h-3 w-3" />
                              </Link>
                            </div>
                          ) : (
                            <div className="mt-3 pt-3 border-t border-hairline/40 flex items-center justify-between text-muted text-[8.5px] uppercase font-bold tracking-wider">
                              <span>NO ACTIVE CASES</span>
                              <Link
                                href="/cases"
                                className="text-[8.5px] text-muted hover:text-white flex items-center font-bold tracking-widest transition-colors"
                              >
                                ADD CASE +
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Register Lead Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4">
            <div className="bg-surface-card border border-white max-w-lg w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-100 flex flex-col" style={{ borderRadius: '0px' }}>
              <div className="px-6 py-4 border-b border-hairline bg-surface-soft flex justify-between items-center">
                <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                  Register New CRM Lead
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-muted hover:text-white text-xs uppercase tracking-wider font-bold transition-colors focus-ring-bmw"
                >
                  CLOSE [✕]
                </button>
              </div>

              <div className="absolute top-2 right-4 flex h-3 w-6 flex-col">
                <div className="flex-1 bg-m-blue-light"></div>
                <div className="flex-1 bg-m-blue-dark"></div>
                <div className="flex-1 bg-m-red"></div>
              </div>

              <form onSubmit={handleCreateLead} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ROHIT SHARMA"
                      value={name}
                      onChange={(e) => setName(e.target.value.toUpperCase())}
                      className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Passport Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Z9876543"
                      value={passport}
                      onChange={(e) => setPassport(e.target.value.toUpperCase())}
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
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. rohit@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Address *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Delhi, India"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw"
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
                    Register Lead
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* AI Eligibility Modal */}
        {showEligibilityModal && selectedLeadForEligibility && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4">
            <div className="bg-surface-card border border-white max-w-4xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-[90vh]" style={{ borderRadius: '0px' }}>
              
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-hairline bg-surface-soft flex justify-between items-center relative">
                <div>
                  <span className="label-machined text-[9px] text-m-blue-light tracking-widest block mb-1">AI CONSULTANT SYSTEMS</span>
                  <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider">
                    Visa Eligibility & Country Recommendation — {selectedLeadForEligibility.name}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setShowEligibilityModal(false);
                    setSelectedLeadForEligibility(null);
                  }}
                  className="text-muted hover:text-white text-xs uppercase tracking-wider font-bold transition-colors focus-ring-bmw cursor-pointer"
                >
                  CLOSE [✕]
                </button>
                
                {/* M Tricolor Stripe Badge */}
                <div className="absolute top-0 left-0 right-0 h-1">
                  <div className="m-stripe h-full"></div>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-0 bg-canvas">
                
                {/* Left Column: Configurator Form */}
                <div className="space-y-4 pr-0 md:pr-4 md:border-r border-hairline/50">
                  <div className="border-b border-hairline pb-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 bg-m-blue-light rounded-full"></span>
                      APPLICANT PROFILE DATA
                    </h4>
                    <p className="text-[10px] text-muted uppercase mt-0.5">Tweak parameters to run live simulator</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Age</label>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={eligibilityForm.age}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, age: parseInt(e.target.value) || 30 })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw font-mono"
                        style={{ borderRadius: '0px' }}
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Marital Status</label>
                      <select
                        value={eligibilityForm.maritalStatus}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, maritalStatus: e.target.value as 'Single' | 'Married' | 'Divorced' | 'Widowed' })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw uppercase tracking-wide bg-surface-soft"
                        style={{ borderRadius: '0px' }}
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Occupation Stability</label>
                      <select
                        value={eligibilityForm.occupation}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, occupation: e.target.value as 'Salaried' | 'Self-Employed' | 'Student' | 'Unemployed' | 'Retired' })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw uppercase tracking-wide bg-surface-soft"
                        style={{ borderRadius: '0px' }}
                      >
                        <option value="Salaried">Salaried</option>
                        <option value="Self-Employed">Self Employed</option>
                        <option value="Student">Student</option>
                        <option value="Retired">Retired</option>
                        <option value="Unemployed">Unemployed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Monthly Income (INR)</label>
                      <input
                        type="number"
                        min="0"
                        step="5000"
                        value={eligibilityForm.monthlyIncome}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, monthlyIncome: parseInt(e.target.value) || 0 })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw font-mono"
                        style={{ borderRadius: '0px' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Travel History (Visas)</label>
                      <select
                        value={eligibilityForm.travelHistoryCount}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, travelHistoryCount: e.target.value as 'None' | '1-2 Countries' | '3+ Countries' })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw uppercase tracking-wide bg-surface-soft"
                        style={{ borderRadius: '0px' }}
                      >
                        <option value="None">No travel history (Fresh Passport)</option>
                        <option value="1-2 Countries">1-2 Countries Visited</option>
                        <option value="3+ Countries">3+ Countries Visited</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Target Simulation Country</label>
                      <select
                        value={eligibilityForm.targetCountry}
                        onChange={(e) => setEligibilityForm({ ...eligibilityForm, targetCountry: e.target.value })}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs text-white focus:outline-none focus:border-white focus-ring-bmw uppercase tracking-wide bg-surface-soft"
                        style={{ borderRadius: '0px' }}
                      >
                        <option value="Australia">Australia</option>
                        <option value="United States">United States</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="Canada">Canada</option>
                        <option value="United Arab Emirates">United Arab Emirates (UAE)</option>
                        <option value="Singapore">Singapore</option>
                        <option value="Thailand">Thailand</option>
                        <option value="Japan">Japan</option>
                        <option value="Germany">Germany (Schengen)</option>
                        <option value="France">France (Schengen)</option>
                        <option value="Italy">Italy (Schengen)</option>
                        <option value="Spain">Spain (Schengen)</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <p className="text-[10px] text-muted italic font-light">
                      * Changes to these selectors instantly refresh the AI scoring and recommended country options.
                    </p>
                  </div>
                </div>

                {/* Right Column: AI Scoring and Alternative Recommendations */}
                <div className="space-y-5 min-h-0 flex flex-col bg-surface-soft/20 p-2">
                  {/* Realtime scoring result card */}
                  {(() => {
                    const result = calculateVisaEligibility({
                      age: eligibilityForm.age,
                      marital_status: eligibilityForm.maritalStatus,
                      occupation: eligibilityForm.occupation,
                      monthly_income: eligibilityForm.monthlyIncome,
                      travel_history_count: eligibilityForm.travelHistoryCount
                    }, eligibilityForm.targetCountry);

                    const recs = recommendCountries({
                      age: eligibilityForm.age,
                      marital_status: eligibilityForm.maritalStatus,
                      occupation: eligibilityForm.occupation,
                      monthly_income: eligibilityForm.monthlyIncome,
                      travel_history_count: eligibilityForm.travelHistoryCount
                    });

                    const prob = result.probability;
                    const statusColor = prob >= 85 ? 'text-emerald-400' : prob >= 70 ? 'text-m-blue-light' : prob >= 50 ? 'text-amber-400' : 'text-m-red';
                    const statusBg = prob >= 85 ? 'bg-emerald-500/10 border-emerald-500/20' : prob >= 70 ? 'bg-m-blue-dark/10 border-m-blue-dark/20' : prob >= 50 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-m-red/10 border-m-red/20';

                    return (
                      <>
                        {/* Simulation Output */}
                        <div className={`p-4 border ${statusBg} relative`}>
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <span className="label-machined text-[9px] text-muted block mb-1">LIVE EVALUATION</span>
                              <h4 className="text-sm font-bold text-white uppercase tracking-wider leading-none">
                                {eligibilityForm.targetCountry} Visa
                              </h4>
                              <p className="text-[9.5px] uppercase font-mono text-muted mt-1.5">
                                Age: {eligibilityForm.age} / {eligibilityForm.occupation} / Income: ₹{eligibilityForm.monthlyIncome.toLocaleString()}
                              </p>
                            </div>
                            
                            {/* Score circular visual simulated with neat flex ring */}
                            <div className="flex flex-col items-center justify-center border-2 border-hairline rounded-full h-16 w-16 bg-surface-soft relative flex-shrink-0">
                              <span className={`text-base font-bold font-mono ${statusColor}`}>{prob}%</span>
                              <span className="text-[6.5px] font-mono text-muted uppercase tracking-tighter leading-none">PROB</span>
                              {/* Small accent bar for high scores */}
                              {prob >= 80 && (
                                <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 animate-ping"></div>
                              )}
                            </div>
                          </div>

                          {/* Strengths & Weaknesses grid */}
                          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-hairline/40">
                            <div>
                              <h5 className="text-[8.5px] font-bold text-emerald-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                                <span className="h-1 w-1 bg-emerald-400 rounded-full"></span> Strengths
                              </h5>
                              <ul className="space-y-1 text-[9px] text-body-strong font-light">
                                {result.strengths.map((str, idx) => (
                                  <li key={idx} className="leading-tight flex items-start gap-1">
                                    <span>•</span> <span>{str}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h5 className="text-[8.5px] font-bold text-m-red uppercase tracking-widest mb-1.5 flex items-center gap-1">
                                <span className="h-1 w-1 bg-m-red rounded-full"></span> Vulnerabilities
                              </h5>
                              <ul className="space-y-1 text-[9px] text-body-strong font-light">
                                {result.weaknesses.map((weak, idx) => (
                                  <li key={idx} className="leading-tight flex items-start gap-1">
                                    <span>•</span> <span>{weak}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* AI Corrective Action Recommendation */}
                          <div className="mt-3.5 bg-surface-soft/80 border border-hairline p-3">
                            <span className="text-[7.5px] font-bold text-m-blue-light font-mono block uppercase tracking-widest mb-1">
                              AI CORRECTIVE RECOMMENDATION
                            </span>
                            <p className="text-[9.5px] text-white italic font-normal leading-relaxed">
                              &ldquo;{result.recommendation}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Country Recommendation Engine */}
                        <div className="flex-1 flex flex-col min-h-[220px] bg-surface-card border border-hairline p-4">
                          <div className="border-b border-hairline pb-2 mb-3">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                              <span className="h-1.5 w-1.5 bg-m-blue-dark rounded-full"></span>
                              COUNTRY RECOMMENDATION ENGINE
                            </h4>
                            <p className="text-[9px] text-muted uppercase mt-0.5">Which country can this profile secure easily?</p>
                          </div>

                          {/* Recommendation list */}
                          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[160px]">
                            {recs.map((rec, index) => {
                              const diffColor = rec.difficulty === 'Easy' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : rec.difficulty === 'Medium' ? 'text-m-blue-light bg-m-blue-dark/10 border-m-blue-dark/20' : 'text-m-red bg-m-red/10 border-m-red/20';
                              const isTarget = rec.country.toLowerCase().includes(eligibilityForm.targetCountry.toLowerCase()) || eligibilityForm.targetCountry.toLowerCase().includes(rec.country.toLowerCase());
                              
                              return (
                                <div 
                                  key={rec.country}
                                  onClick={() => setEligibilityForm({ ...eligibilityForm, targetCountry: rec.country })}
                                  className={`flex items-center justify-between p-2 border text-[10px] font-mono cursor-pointer hover:bg-surface-soft transition-colors ${isTarget ? 'border-white bg-surface-soft/80' : 'border-hairline bg-surface-soft/20'}`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-[8px] text-muted">#{index + 1}</span>
                                    <span className="font-bold text-white uppercase">{rec.country}</span>
                                    {isTarget && (
                                      <span className="text-[8px] bg-white text-black font-bold font-sans px-1 uppercase tracking-tighter">SIMULATED</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className={`text-[8.5px] uppercase font-bold border px-1.5 py-0.5 leading-none ${diffColor}`}>
                                      {rec.difficulty}
                                    </span>
                                    <span className={`font-bold ${rec.score >= 80 ? 'text-emerald-400' : rec.score >= 60 ? 'text-amber-400' : 'text-m-red'}`}>
                                      {rec.score}%
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-hairline flex justify-between items-center bg-surface-soft">
                <span className="text-[9px] text-muted font-mono uppercase">
                  SIMULATOR STATE: UNSAVED PARAMETERS WILL NOT PERSIST IN PROFILE
                </span>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEligibilityModal(false);
                      setSelectedLeadForEligibility(null);
                    }}
                    className="px-4 py-2 border border-hairline text-xs font-bold uppercase tracking-widest text-muted hover:text-white transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveEligibility}
                    className="px-5 py-2.5 bg-white hover:bg-white/90 text-black text-xs font-bold uppercase tracking-widest transition-colors duration-150 focus-ring-bmw cursor-pointer"
                    style={{ borderRadius: '0px' }}
                  >
                    Save & Sync Profile
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}
