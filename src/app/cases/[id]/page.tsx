'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import DocumentViewer from '@/components/document-viewer';
import { VCMSDB, VisaCase, Applicant, ChecklistItem, DocumentRecord, OCRExtraction } from '@/lib/db';
import { FileText, ClipboardList, CheckCircle2, User, Landmark, ShieldAlert, ArrowLeft, UploadCloud, AlertTriangle, ShieldCheck } from 'lucide-react';
import { getNameSimilarity, isStatementStale, isPassportExpiringSoon, isPassportExpired } from '@/lib/validators';
import Link from 'next/link';

export default function CaseDetails({ params }: { params: { id: string } }) {
  const caseId = params.id;
  const [role, setRole] = useState('visa_officer');
  const [visaCase, setVisaCase] = useState<VisaCase | null>(null);
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentRecord | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<string>('');
  const [extractions, setExtractions] = useState<OCRExtraction[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'checklist' | 'ai_analysis'>('checklist');

  // Notes state
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');

  // OCR and upload states
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    const c = VCMSDB.getCaseById(caseId);
    if (c) {
      setVisaCase(c);
      const apps = VCMSDB.getApplicants();
      const app = apps.find((a) => a.id === c.applicant_id);
      if (app) setApplicant(app);

      setChecklist(VCMSDB.getChecklistItems(caseId));
      setDocuments(VCMSDB.getDocuments(caseId));
      setNotes(VCMSDB.getNotes(caseId));
    }
  }, [caseId]);

  useEffect(() => {
    if (selectedDoc) {
      setExtractions(VCMSDB.getExtractions(selectedDoc.id));
    } else {
      setExtractions([]);
    }
  }, [selectedDoc]);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleCaseStatusChange = (status: VisaCase['status']) => {
    if (!visaCase) return;
    const updated = VCMSDB.updateCaseStatus(visaCase.id, status);
    setVisaCase(updated);
  };

  const handleChecklistStatusChange = (itemId: string, status: ChecklistItem['status']) => {
    VCMSDB.updateChecklistStatus(itemId, status);
    setChecklist(VCMSDB.getChecklistItems(caseId));
  };

  const handleOcrValueChange = (extractionId: string, value: string) => {
    VCMSDB.updateExtractionValue(extractionId, value);
    if (selectedDoc) {
      setExtractions(VCMSDB.getExtractions(selectedDoc.id));
    }
  };

  const handleApproveOcr = () => {
    if (!selectedDoc || !visaCase) return;

    // Simulate database record update
    const docsList = VCMSDB.getDocuments();
    const docIdx = docsList.findIndex(d => d.id === selectedDoc.id);
    if (docIdx !== -1) {
      docsList[docIdx].review_status = 'approved';
      localStorage.setItem('vcms_documents', JSON.stringify(docsList));
      setSelectedDoc(docsList[docIdx]);
      setDocuments(VCMSDB.getDocuments(visaCase.id));

      // Auto update checklist status to Approved
      const items = VCMSDB.getChecklistItems(visaCase.id);
      const item = items.find(i => i.document_name === selectedDoc.document_type);
      if (item) {
        VCMSDB.updateChecklistStatus(item.id, 'Approved');
        setChecklist(VCMSDB.getChecklistItems(caseId));
      }
    }
  };

  const handleUploadSimulate = (docType: string) => {
    if (!visaCase) return;
    setUploading(true);

    setTimeout(() => {
      // Simulate file upload to storage & OCR extraction triggers
      const doc = VCMSDB.addDocument(
        visaCase.id,
        docType,
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
      );

      // Add default mock OCR extractions
      const docId = doc.id;
      if (docType === 'Passport' && applicant) {
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Passport Number', field_value: applicant.passport_number, confidence_score: 99 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Name', field_value: applicant.name.toUpperCase(), confidence_score: 98 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'DOB', field_value: applicant.dob, confidence_score: 97 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Expiry Date', field_value: '2034-05-15', confidence_score: 95 });
      } else if (docType === 'Bank Statement') {
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Account Holder', field_value: applicant?.name.toUpperCase() || 'CLIENT', confidence_score: 96 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Account Number', field_value: '9876543210', confidence_score: 99 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Average Balance', field_value: '142000', confidence_score: 94 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Closing Balance', field_value: '185000', confidence_score: 97 });
      } else if (docType === 'Salary Slip') {
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Employer', field_value: 'EasyStay Tech Ltd', confidence_score: 98 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Salary', field_value: '75000', confidence_score: 99 });
        VCMSDB.addExtraction({ document_id: docId, field_name: 'Month', field_value: 'May 2026', confidence_score: 95 });
      }

      // Complete OCR simulation status
      const docsList = VCMSDB.getDocuments();
      const docIdx = docsList.findIndex(d => d.id === doc.id);
      if (docIdx !== -1) {
        docsList[docIdx].ocr_status = 'completed';
        docsList[docIdx].review_status = 'under_review';
        localStorage.setItem('vcms_documents', JSON.stringify(docsList));
      }

      setUploading(false);
      setDocuments(VCMSDB.getDocuments(visaCase.id));
      setChecklist(VCMSDB.getChecklistItems(caseId));

      const updatedDoc = VCMSDB.getDocuments(visaCase.id).find(d => d.id === doc.id);
      if (updatedDoc) setSelectedDoc(updatedDoc);
    }, 1500);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote || !visaCase) return;
    VCMSDB.addNote(visaCase.id, newNote, role === 'visa_officer' ? 'u1' : 'u2');
    setNewNote('');
    setNotes(VCMSDB.getNotes(visaCase.id));
  };

  if (!visaCase || !applicant) {
    return (
      <div className="flex bg-slate-950 min-h-screen text-slate-100 items-center justify-center font-sans">
        <div className="text-center text-slate-500">Case details not found.</div>
      </div>
    );
  }

  const selectedItemDoc = documents.find(d => d.document_type === selectedDocType);

  return (
    <div className="flex bg-slate-950 min-h-screen text-slate-100 font-sans">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <Link
              href="/cases"
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h2 className="text-sm font-semibold text-slate-200">
                Case details: {applicant.name} ({visaCase.country} {visaCase.visa_type})
              </h2>
              <span className="text-[10px] text-slate-500 font-mono">
                Case ID: {visaCase.id}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="text-xs text-slate-450 font-semibold uppercase">Case Status:</label>
            <select
              value={visaCase.status}
              onChange={(e) => handleCaseStatusChange(e.target.value as any)}
              className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
            >
              <option value="Documentation Pending">Documentation Pending</option>
              <option value="Under Review">Under Review</option>
              <option value="Ready for Submission">Ready for Submission</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </header>

        {/* Workspace Panels */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Left Column - Controls/Tabs */}
          <div className="w-[450px] border-r border-slate-800 flex flex-col overflow-hidden bg-slate-900/10">
            {/* Tab navigation */}
            <div className="flex border-b border-slate-800/80 bg-slate-900/30">
              <button
                onClick={() => setActiveTab('checklist')}
                className={`flex-1 py-3.5 text-center text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'checklist'
                    ? 'border-indigo-500 text-indigo-400 bg-slate-900/20'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                Checklist
              </button>
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-3.5 text-center text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'overview'
                    ? 'border-indigo-500 text-indigo-400 bg-slate-900/20'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                Notes & Logs
              </button>
              <button
                onClick={() => setActiveTab('ai_analysis')}
                className={`flex-1 py-3.5 text-center text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === 'ai_analysis'
                    ? 'border-indigo-500 text-indigo-400 bg-slate-900/20'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                AI Analysis
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-6 min-h-0">
              {activeTab === 'checklist' && (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-300 mb-4">Required Documents Checklist</h3>
                  <div className="space-y-2.5">
                    {checklist.map((item) => {
                      const docRecord = documents.find((d) => d.document_type === item.document_name);
                      const isSelected = selectedDocType === item.document_name;

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setSelectedDocType(item.document_name);
                            if (docRecord) setSelectedDoc(docRecord);
                            else setSelectedDoc(null);
                          }}
                          className={`border rounded-xl p-4 cursor-pointer transition duration-150 ${
                            isSelected
                              ? 'border-indigo-500/80 bg-indigo-500/5'
                              : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div
                                className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                  item.status === 'Approved'
                                    ? 'bg-emerald-500/10 text-emerald-400'
                                    : item.status === 'Uploaded' || item.status === 'Under Review'
                                    ? 'bg-cyan-500/10 text-cyan-400'
                                    : 'bg-slate-800 text-slate-500'
                                }`}
                              >
                                {item.status === 'Approved' ? (
                                  <CheckCircle2 className="h-5 w-5" />
                                ) : (
                                  <FileText className="h-5 w-5" />
                                )}
                              </div>
                              <div>
                                <h4 className="text-sm font-semibold text-slate-200">{item.document_name}</h4>
                                <span className="text-[10px] text-slate-500">
                                  {docRecord ? `Uploaded at ${new Date(docRecord.uploaded_at).toLocaleDateString()}` : 'Missing file'}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                                item.status === 'Approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : item.status === 'Under Review'
                                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                                  : item.status === 'Uploaded'
                                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                  : 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                              }`}
                            >
                              {item.status}
                            </span>
                          </div>

                          {/* Quick Actions (Simulate file upload) */}
                          {isSelected && (
                            <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                              {!docRecord ? (
                                <button
                                  type="button"
                                  disabled={uploading}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUploadSimulate(item.document_name);
                                  }}
                                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-xs font-semibold text-slate-200 border border-slate-750 rounded transition"
                                >
                                  <UploadCloud className="h-4 w-4 text-indigo-400" />
                                  {uploading ? 'Processing OCR...' : 'Upload Mock PDF'}
                                </button>
                              ) : (
                                <div className="flex w-full items-center gap-2">
                                  <label className="text-[10px] text-slate-500 uppercase font-semibold">Status Check:</label>
                                  <select
                                    value={item.status}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      handleChecklistStatusChange(item.id, e.target.value as any);
                                    }}
                                    className="flex-1 bg-slate-950 border border-slate-800 text-slate-350 text-xs rounded px-2 py-1 focus:outline-none"
                                  >
                                    <option value="Missing">Missing</option>
                                    <option value="Uploaded">Uploaded</option>
                                    <option value="Under Review">Under Review</option>
                                    <option value="Approved">Approved</option>
                                    <option value="Rejected">Rejected</option>
                                  </select>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Info */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Applicant Info</h3>
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Name:</span>
                        <span className="text-slate-200 font-semibold">{applicant.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Passport:</span>
                        <span className="text-slate-200 font-mono">{applicant.passport_number}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">DOB:</span>
                        <span className="text-slate-200">{applicant.dob}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Travel Date:</span>
                        <span className="text-slate-200">{visaCase.travel_date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notes Add */}
                  <form onSubmit={handleAddNote} className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400 uppercase">Add Internal Note</label>
                    <textarea
                      rows={3}
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Type follow-up details or notes..."
                      className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-xs font-semibold text-slate-200 border border-slate-750 rounded transition"
                    >
                      Log Note
                    </button>
                  </form>

                  {/* Notes List */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase">Recent Notes</h4>
                    {notes.length === 0 ? (
                      <p className="text-xs text-slate-600 italic">No notes created.</p>
                    ) : (
                      notes.map((n) => (
                        <div key={n.id} className="bg-slate-900/40 border border-slate-850 p-3.5 rounded-lg space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                            <span>{n.created_by === 'u1' ? 'Priya (Officer)' : 'Amit (Reviewer)'}</span>
                            <span>{new Date(n.created_at).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-350">{n.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'ai_analysis' && (() => {
                // Calculate dynamic validation results from database states
                const passportDoc = documents.find(d => d.document_type === 'Passport');
                const statementDoc = documents.find(d => d.document_type === 'Bank Statement');

                const passportExts = passportDoc ? VCMSDB.getExtractions(passportDoc.id) : [];
                const statementExts = statementDoc ? VCMSDB.getExtractions(statementDoc.id) : [];

                const passportNumField = passportExts.find(e => e.field_name === 'Passport Number')?.field_value || '';
                const passportExpiryField = passportExts.find(e => e.field_name === 'Expiry Date')?.field_value || '';
                const passportNameField = passportExts.find(e => e.field_name === 'Name')?.field_value || '';

                const bankHolderField = statementExts.find(e => e.field_name === 'Account Holder')?.field_value || '';
                const bankAvgField = statementExts.find(e => e.field_name === 'Average Balance')?.field_value || '';
                const bankClsField = statementExts.find(e => e.field_name === 'Closing Balance')?.field_value || '';

                const rulesChecks = [];

                // 1. Passport Expiry
                if (passportExpiryField) {
                  const expired = isPassportExpired(passportExpiryField);
                  const nearExpiry = isPassportExpiringSoon(passportExpiryField, visaCase.travel_date);
                  
                  if (expired) {
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Critical', details: 'Passport is expired.', resolution: 'Provide new passport.' });
                  } else if (nearExpiry) {
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Warning', details: 'Expires within 6 months of travel.', resolution: 'Check country entry requirements.' });
                  } else {
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Passed', details: `Valid until ${passportExpiryField}`, resolution: 'No action.' });
                  }
                } else {
                  rulesChecks.push({ name: 'Passport Expiry', status: 'Pending', details: 'Passport document not uploaded or parsed.', resolution: 'Upload Passport.' });
                }

                // 2. Name Mismatch check
                if (passportNameField && bankHolderField) {
                  const similarity = getNameSimilarity(passportNameField, bankHolderField);
                  if (similarity < 85) {
                    rulesChecks.push({
                      name: 'Name Mismatch Check',
                      status: 'Warning',
                      details: `Name similarity is ${similarity}% (Passport: "${passportNameField}", Statement: "${bankHolderField}").`,
                      resolution: 'Provide official marriage/name change certificate.'
                    });
                  } else {
                    rulesChecks.push({
                      name: 'Name Mismatch Check',
                      status: 'Passed',
                      details: `Match confidence score: ${similarity}%.`,
                      resolution: 'No action.'
                    });
                  }
                } else {
                  rulesChecks.push({
                    name: 'Name Mismatch Check',
                    status: 'Pending',
                    details: 'Awaiting passport and statement parsed values.',
                    resolution: 'Upload and approve both documents.'
                  });
                }

                // 3. Statement Stale Check
                if (statementDoc) {
                  const isStale = isStatementStale(statementDoc.uploaded_at);
                  if (isStale) {
                    rulesChecks.push({ name: 'Statement Recency', status: 'Warning', details: 'Bank statement is older than 30 days.', resolution: 'Request fresh statement.' });
                  } else {
                    rulesChecks.push({ name: 'Statement Recency', status: 'Passed', details: 'Statement is within 30 days of submission.', resolution: 'No action.' });
                  }
                } else {
                  rulesChecks.push({ name: 'Statement Recency', status: 'Pending', details: 'Bank statement not uploaded.', resolution: 'Upload Bank Statement.' });
                }

                // 4. Large Deposit Spike Check
                if (bankAvgField && bankClsField) {
                  const avg = parseFloat(bankAvgField);
                  const cls = parseFloat(bankClsField);
                  if (cls > (avg * 2)) {
                    rulesChecks.push({
                      name: 'Transaction Trend Analysis',
                      status: 'Warning',
                      details: `Closing balance (${bankClsField}) is double the average (${bankAvgField}).`,
                      resolution: 'Flagged for unexplained lump-sum deposits.'
                    });
                  } else {
                    rulesChecks.push({
                      name: 'Transaction Trend Analysis',
                      status: 'Passed',
                      details: 'No unexplained spikes detected.',
                      resolution: 'No action.'
                    });
                  }
                } else {
                  rulesChecks.push({
                    name: 'Transaction Trend Analysis',
                    status: 'Pending',
                    details: 'Awaiting parsed average/closing balances.',
                    resolution: 'Upload and approve Bank Statement.'
                  });
                }

                // Compute aggregate risk
                let riskScore = 'Low';
                let riskColorClass = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
                
                const hasCritical = rulesChecks.some(c => c.status === 'Critical');
                const hasWarning = rulesChecks.some(c => c.status === 'Warning');

                if (hasCritical) {
                  riskScore = 'Critical';
                  riskColorClass = 'bg-rose-500/10 text-rose-500 border border-rose-500/20 animate-pulse';
                } else if (hasWarning) {
                  const warningsCount = rulesChecks.filter(c => c.status === 'Warning').length;
                  riskScore = warningsCount >= 2 ? 'High' : 'Medium';
                  riskColorClass = warningsCount >= 2
                    ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
                }

                return (
                  <div className="space-y-6">
                    {/* Risk Badge Card */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI Case Risk Level</h4>
                        <div className="text-sm text-slate-350 mt-1">
                          Calculated based on {rulesChecks.filter(c => c.status !== 'Passed' && c.status !== 'Pending').length} active flags.
                        </div>
                      </div>
                      <span className={`px-4 py-2 rounded-xl text-sm font-extrabold uppercase tracking-widest ${riskColorClass}`}>
                        {riskScore} Risk
                      </span>
                    </div>

                    {/* Rules Checklists */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-slate-500 uppercase">Automated Validation Rules</h4>
                      
                      <div className="space-y-2.5">
                        {rulesChecks.map((rule) => (
                          <div key={rule.name} className="bg-slate-900 border border-slate-850 p-4 rounded-xl space-y-2">
                            <div className="flex justify-between items-center">
                              <h5 className="text-sm font-semibold text-slate-200">{rule.name}</h5>
                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                rule.status === 'Passed'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : rule.status === 'Critical'
                                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                  : rule.status === 'Warning'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : 'bg-slate-800 text-slate-500 border border-slate-750'
                              }`}>
                                {rule.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">{rule.details}</p>
                            {rule.status !== 'Passed' && (
                              <div className="text-[10px] text-indigo-400 bg-indigo-500/5 p-2 rounded border border-indigo-500/10">
                                <span className="font-semibold">Recommendation:</span> {rule.resolution}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Right Column - Side-by-side Preview Frame */}
          <div className="flex-1 p-6 overflow-hidden">
            <DocumentViewer
              fileUrl={selectedDoc?.file_url}
              documentType={selectedDoc?.document_type}
              ocrStatus={selectedDoc?.ocr_status}
              reviewStatus={selectedDoc?.review_status}
              ocrData={extractions}
              onValueChange={handleOcrValueChange}
              onApprove={handleApproveOcr}
              role={role}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
