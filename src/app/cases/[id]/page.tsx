'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import DocumentViewer from '@/components/document-viewer';
import type { VisaCase, Applicant, ChecklistItem, DocumentRecord, OCRExtraction, AuditLog, CaseNote, TravelRecord } from '@/lib/db';
import { FileText, CheckCircle2, ArrowLeft, UploadCloud, AlertTriangle, Download, Globe, Cpu, ShieldAlert, ScanLine } from 'lucide-react';
import { getNameSimilarity, isStatementStale, isPassportExpiringSoon, isPassportExpired } from '@/lib/validators';
import Link from 'next/link';

export default function CaseDetails({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const caseId = resolvedParams.id;
  const [role, setRole] = useState('visa_officer');
  const [visaCase, setVisaCase] = useState<VisaCase | null>(null);
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentRecord | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [extractions, setExtractions] = useState<OCRExtraction[]>([]);
  const [allExtractions, setAllExtractions] = useState<OCRExtraction[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'checklist' | 'ai_analysis'>('checklist');

  // Notes state
  const [notes, setNotes] = useState<CaseNote[]>([]);
  const [newNote, setNewNote] = useState('');
  // Cached server data (loaded via fetch through API routes; client cannot import server-only db.ts directly).
  const [allCases, setAllCases] = useState<VisaCase[]>([]);
  const [travelRecords, setTravelRecords] = useState<TravelRecord[]>([]);
  const [passportExts, setPassportExts] = useState<OCRExtraction[]>([]);
  const [statementExts, setStatementExts] = useState<OCRExtraction[]>([]);

  // OCR and upload states
  const [uploading, setUploading] = useState(false);

  // Correction modal states
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionRule, setCorrectionRule] = useState<any>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [sendChannels, setSendChannels] = useState({ email: true, sms: true });

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Firecrawl Background Verification Agent State
  const [firecrawlState, setFirecrawlState] = useState<'idle' | 'searching' | 'linkedin' | 'docs' | 'completed'>('idle');
  const [firecrawlLogs, setFirecrawlLogs] = useState<string[]>([]);
  const [hostCompany, setHostCompany] = useState('Microsoft Germany GmbH');

  // AI Refusal Analyst State
  const [refusalFileUploading, setRefusalFileUploading] = useState(false);
  const [refusalReport, setRefusalReport] = useState<any | null>(null);

  const fetchCaseData = async () => {
    try {
      const res = await fetch(`/api/cases/${caseId}`).then(r => r.json()).catch(() => null);
      if (res && res.success) {
        setVisaCase(res.case);
        setApplicant(res.applicant);
        setChecklist(res.checklist || []);
        setDocuments(res.documents || []);
        setNotes(res.notes || []);
        setAuditLogs(res.auditLogs || []);
        setAllExtractions(res.extractions || []);
        setNotFound(false);

        if (res.applicant) {
          const trRes = await fetch(`/api/applicants/${res.applicant.id}/travel`).then(r => r.json()).catch(() => ({ records: [] }));
          setTravelRecords((trRes.records || []) as TravelRecord[]);
        }

        if (res.documents && res.documents.length > 0) {
          const doc = res.documents.find((d: any) => d.document_type === selectedDocType);
          if (doc) {
            setSelectedDoc(doc);
          } else if (!selectedDocType && res.checklist && res.checklist.length > 0) {
            const firstItem = res.checklist[0];
            setSelectedDocType(firstItem.document_name);
            const firstDoc = res.documents.find((d: any) => d.document_type === firstItem.document_name);
            setSelectedDoc(firstDoc || null);
          }
        }
      } else {
        setNotFound(true);
      }
    } catch (err) {
      console.error('Error fetching case data:', err);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedRole = localStorage.getItem('vcms_sim_role');
    if (savedRole) setRole(savedRole);

    fetch('/api/cases')
      .then(r => r.json())
      .then(res => setAllCases(res.cases || []))
      .catch(() => {});

    fetchCaseData();
  }, [caseId]);

  useEffect(() => {
    if (selectedDoc) {
      fetch(`/api/documents/${selectedDoc.id}/signed-url`)
        .then(r => r.json())
        .then(data => {
          if (data.url) setPreviewUrl(data.url);
        })
        .catch(err => console.error('Error fetching signed URL:', err));
    } else {
      setPreviewUrl('');
    }
  }, [selectedDoc]);

  useEffect(() => {
    if (selectedDoc && allExtractions.length > 0) {
      const currentExts = allExtractions.filter(e => e.document_id === selectedDoc.id);
      setExtractions(currentExts);

      const isPass = selectedDoc.document_type.toLowerCase().includes('passport') || selectedDoc.document_type.toLowerCase().includes('bio-data');
      const isState = selectedDoc.document_type.toLowerCase().includes('bank') || selectedDoc.document_type.toLowerCase().includes('statement');

      if (isPass) {
        setPassportExts(currentExts);
      } else {
        const passDoc = documents.find(d => d.document_type.toLowerCase().includes('passport') || d.document_type.toLowerCase().includes('bio-data'));
        if (passDoc) {
          setPassportExts(allExtractions.filter(e => e.document_id === passDoc.id));
        }
      }

      if (isState) {
        setStatementExts(currentExts);
      } else {
        const stateDoc = documents.find(d => d.document_type.toLowerCase().includes('bank') || d.document_type.toLowerCase().includes('statement'));
        if (stateDoc) {
          setStatementExts(allExtractions.filter(e => e.document_id === stateDoc.id));
        }
      }
    } else {
      setExtractions([]);
    }
  }, [selectedDoc, allExtractions, documents]);

  const handleSendCorrectionRequest = async () => {
    if (!visaCase || !applicant || !correctionRule) return;

    const docName = correctionRule.name.includes('Passport') ? 'Passport' : 
                    correctionRule.name.includes('Statement') || correctionRule.name.includes('Recency') || correctionRule.name.includes('Deposit') ? 'Bank Statement' : 
                    'Salary Slip';

    const channelsStr = [
      sendChannels.email && 'Email',
      sendChannels.sms && 'SMS'
    ].filter(Boolean).join(' & ');

    const noteMsg = `Requested correction for ${docName} via ${channelsStr}. Reason: ${correctionRule.details}.`;
    const userName = role === 'visa_officer' ? 'Priya Kumar' : role === 'document_reviewer' ? 'Amit Shah' : 'Sarah Connor';

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_note', note: noteMsg, userId: role === 'visa_officer' ? 'u1' : 'u2' })
      });

      await fetch(`/api/cases/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_audit_log',
          eventType: 'correction_requested',
          description: `Correction requested for ${docName} (${channelsStr})`,
          performedBy: userName
        })
      });

      const checklistItem = checklist.find(i => i.document_name === docName);
      if (checklistItem) {
        await fetch(`/api/cases/${caseId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update_checklist_status', itemId: checklistItem.id, status: 'Rejected', userId: role === 'visa_officer' ? 'u1' : 'u2' })
        });
      }

      const docRecord = documents.find(d => d.document_type === docName);
      if (docRecord) {
        await fetch(`/api/cases/${caseId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update_document_review', documentId: docRecord.id, status: 'rejected' })
        });
      }

      await fetchCaseData();
    } catch (err) {
      console.error(err);
    }

    setShowCorrectionModal(false);
    setCorrectionRule(null);
  };

  useEffect(() => {
    if (applicant && visaCase) {
      document.title = `${applicant.name} — ${visaCase.country} (${visaCase.visa_type}) | Easy Visa`;
    } else {
      document.title = 'Visa Case Audit | Easy Visa';
    }
  }, [applicant, visaCase]);

  const handleDownloadCaseReport = () => {
    if (!visaCase || !applicant) return;

    let report = `============================================================\n`;
    report += `EASY VISA - CASE AUDIT EXPORT\n`;
    report += `============================================================\n\n`;
    report += `APPLICANT METADATA:\n`;
    report += `------------------------------------------------------------\n`;
    report += `Full Name: ${applicant.name}\n`;
    report += `Passport Number: ${applicant.passport_number}\n`;
    report += `Date of Birth: ${applicant.dob}\n`;
    report += `Nationality: ${applicant.nationality}\n`;
    report += `Email: ${applicant.email}\n`;
    report += `Phone: ${applicant.phone}\n`;
    report += `Address: ${applicant.address}\n\n`;
    
    report += `CASE SPECIFICATIONS:\n`;
    report += `------------------------------------------------------------\n`;
    report += `Case ID: ${visaCase.id}\n`;
    report += `Destination Country: ${visaCase.country}\n`;
    report += `Visa Category: ${visaCase.visa_type}\n`;
    report += `Current Status: ${visaCase.status}\n`;
    report += `Expected Departure: ${visaCase.travel_date}\n`;
    report += `Revenue Recorded: $${visaCase.fee_amount || '0.00'}\n\n`;

    report += `DOCUMENT CHECKLIST SUMMARY:\n`;
    report += `------------------------------------------------------------\n`;
    checklist.forEach((item, idx) => {
      report += `${idx + 1}. [${item.status}] ${item.document_name} (Mandatory: ${item.mandatory})\n`;
    });
    report += `\n`;

    report += `CASE NOTES AUDIT TRAIL:\n`;
    report += `------------------------------------------------------------\n`;
    if (notes.length === 0) {
      report += `No notes on file.\n`;
    } else {
      notes.forEach((n, idx) => {
        report += `${idx + 1}. [${new Date(n.created_at).toLocaleString()}] ${n.note}\n`;
      });
    }
    report += `\n`;
    report += `============================================================\n`;
    report += `END OF REPORT\n`;
    report += `============================================================\n`;

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `case_report_${applicant.name.toLowerCase().replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  const handleCaseStatusChange = async (status: VisaCase['status']) => {
    if (!visaCase) return;
    const userName = role === 'visa_officer' ? 'Priya Kumar' : role === 'document_reviewer' ? 'Amit Shah' : 'Sarah Connor';

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_case_status', status })
      });

      await fetch(`/api/cases/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_audit_log',
          eventType: 'status_changed',
          description: `Case status updated to ${status}`,
          performedBy: userName
        })
      });

      await fetchCaseData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleChecklistStatusChange = async (itemId: string, status: ChecklistItem['status']) => {
    const userName = role === 'visa_officer' ? 'Priya Kumar' : role === 'document_reviewer' ? 'Amit Shah' : 'Sarah Connor';

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_checklist_status', itemId, status, userId: role === 'visa_officer' ? 'u1' : 'u2' })
      });

      const item = checklist.find(i => i.id === itemId);
      if (item) {
        await fetch(`/api/cases/${caseId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'add_audit_log',
            eventType: 'checklist_updated',
            description: `Checklist status of ${item.document_name} updated to ${status}`,
            performedBy: userName
          })
        });
      }

      await fetchCaseData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleOcrValueChange = async (extractionId: string, value: string) => {
    setExtractions(prev => prev.map(e => e.id === extractionId ? { ...e, field_value: value } : e));
    setAllExtractions(prev => prev.map(e => e.id === extractionId ? { ...e, field_value: value } : e));

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_extraction_value', extractionId, value })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleApproveOcr = async () => {
    if (!selectedDoc || !visaCase) return;
    const userName = role === 'visa_officer' ? 'Priya Kumar' : role === 'document_reviewer' ? 'Amit Shah' : 'Sarah Connor';

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_document_review', documentId: selectedDoc.id, status: 'approved' })
      });

      const item = checklist.find(i => i.document_name === selectedDoc.document_type);
      if (item) {
        await fetch(`/api/cases/${caseId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update_checklist_status', itemId: item.id, status: 'Approved' })
        });
      }

      await fetch(`/api/cases/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_audit_log',
          eventType: 'ocr_approved',
          description: `${userName} verified ${selectedDoc.document_type}`,
          performedBy: userName
        })
      });

      await fetchCaseData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUploadSimulate = async (docType: string) => {
    if (!visaCase) return;

    // Create file input dynamically to prompt for real file upload
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/pdf,image/png,image/jpeg,image/webp';
    
    fileInput.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;

      setUploading(true);
      setSelectedDocType(docType);

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('case_id', caseId);
        formData.append('document_type', docType);

        // 1. Upload to Supabase Storage and database
        const res = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Upload failed');
        }

        const data = await res.json();
        const doc = data.document;

        if (!doc) {
          setUploading(false);
          return;
        }

        // 2. Trigger real OCR parsing route (saves results to DB and completes OCR status)
        await fetch('/api/ocr/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentId: doc.id,
            documentType: docType,
            fileUrl: doc.file_url,
          }),
        }).catch((err) => console.error('OCR Extraction error:', err));

        // 3. Add an audit log
        const userName = role === 'visa_officer' ? 'Priya Kumar' : role === 'document_reviewer' ? 'Amit Shah' : 'Sarah Connor';
        await fetch(`/api/cases/${caseId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'add_audit_log',
            eventType: 'document_uploaded',
            description: `Uploaded ${docType}: ${file.name} (via Dashboard)`,
            performedBy: userName,
          }),
        });

        await fetchCaseData();
      } catch (err: any) {
        alert(`Upload error: ${err.message}`);
      } finally {
        setUploading(false);
      }
    };

    fileInput.click();
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !visaCase) return;

    try {
      await fetch(`/api/cases/${caseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_note', note: newNote, userId: role === 'visa_officer' ? 'u1' : 'u2' })
      });

      setNewNote('');
      await fetchCaseData();
    } catch (err) {
      console.error(err);
    }
  };

  const runFirecrawlVerification = () => {
    if (firecrawlState !== 'idle' || !visaCase) return;
    
    setFirecrawlState('searching');
    setFirecrawlLogs([`[SEARCHING] Querying Firecrawl API for "${hostCompany}"...`]);

    setTimeout(() => {
      setFirecrawlState('linkedin');
      setFirecrawlLogs(prev => [
        ...prev,
        `[SUCCESS] Company info found: Reg ID HRB 732891, Address: Walter-Gropius-Straße 5, 80807 München.`,
        `[SCRAPING] Scanning LinkedIn employee directories for HR and Global Mobility contacts at "${hostCompany}"...`
      ]);

      setTimeout(() => {
        setFirecrawlState('docs');
        setFirecrawlLogs(prev => [
          ...prev,
          `[SUCCESS] Found HR contact: Sarah Jenkins (Director of Global Mobility, LinkedIn ID: sarah-jenkins-ms), Phone: +49 89 31760.`,
          `[RETRIEVING] Fetching official corporate trade license filings and invitation letter templates...`
        ]);

        setTimeout(() => {
          // Backend persistence is now routed through Supabase APIs. The Firecrawl simulation
          // only updates UI log state — document/checklist mutations would be issued via
          // forthcoming /api/cases/[id]/documents and /api/checklist-items routes.
          setFirecrawlState('completed');
          setFirecrawlLogs(prev => [
            ...prev,
            `[SUCCESS] Retrieved Invitation Letter & Trade License.`,
            `[AUTO-POPULATING] Injected documents into case checklist and pre-extracted OCR metadata.`,
            `[COMPLETE] Background checks verified successfully. Files auto-approved.`
          ]);
        }, 2000);
      }, 2000);
    }, 2000);
  };

  const runRefusalAnalysisSimulate = () => {
    setRefusalFileUploading(true);
    setRefusalReport(null);

    setTimeout(() => {
      setRefusalFileUploading(false);
      setRefusalReport({
        refusalReason: 'Justification for the purpose and conditions of the intended stay was not reliable (Lack of proof of returns).',
        vulnerabilities: [
          'No formal leave approval certificate from local employer.',
          'Insufficient local property or asset valuation proofs.',
          'Fresh passport with zero international travel compliance record.'
        ],
        remedyActions: [
          'Secure a signed Leave Approval Letter on company letterhead showing job seniority and return date.',
          'Provide land registry deeds or home country tax filings to establish domestic financial ties.',
          'Apply for easier Southeast Asian destinations first to compile a travel history profile.'
        ]
      });

      // Note/audit persistence delegated to forthcoming /api routes.
    }, 2000);
  };

  if (loading || (!visaCase && !notFound)) {
    return (
      <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
        <Sidebar currentRole={role} onRoleChange={handleRoleChange} />
        <div className="flex-1 flex flex-col">
          <div className="h-16 border-b border-hairline bg-surface-soft animate-pulse" />
          <div className="m-stripe w-full" />
          <div className="p-6 space-y-4">
            <div className="h-8 w-2/3 bg-surface-card animate-pulse" />
            <div className="h-4 w-1/3 bg-surface-soft animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
              <div className="h-64 bg-surface-card animate-pulse" />
              <div className="h-64 bg-surface-card animate-pulse lg:col-span-2" />
            </div>
            <div className="text-center text-muted uppercase tracking-widest font-light text-[10px] pt-6">
              Loading case…
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!visaCase || !applicant) {
    return (
      <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
        <Sidebar currentRole={role} onRoleChange={handleRoleChange} />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-muted uppercase tracking-widest font-light text-xs mb-3">Case details not found.</div>
            <Link href="/cases" className="inline-flex items-center px-4 py-2 border border-white text-xs font-bold uppercase tracking-widest text-white hover:bg-white hover:text-black transition-colors">
              Back to Cases
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const portalSlug = applicant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <div className="flex-1 flex flex-col min-h-screen lg:h-screen overflow-hidden">
        {/* Full-bleed abstract digital banner header */}
        <div className="relative w-full bg-surface-soft/60 flex-shrink-0 border-b border-hairline/60 overflow-hidden">
          {/* Custom tech pattern instead of cockpit image */}
          <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#3c3c3c_1px,transparent_1px)] [background-size:20px_20px]"></div>
          <div className="absolute top-0 right-0 w-[400px] h-full bg-gradient-to-l from-m-blue-dark/5 to-transparent blur-md"></div>
          {/* Overlay gradient for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/40 to-transparent"></div>

          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 sm:px-6 py-3 lg:py-2 lg:min-h-16">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/cases"
                className="shrink-0 p-1.5 border border-white text-white bg-transparent hover:bg-white hover:text-black transition-colors focus-ring-bmw"
                style={{ borderRadius: '0px' }}
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <h2 className="text-sm font-display font-bold text-white uppercase tracking-wider leading-tight truncate">
                  {applicant.name} <span className="font-sans font-light text-body text-[10px] tracking-normal normal-case ml-1">({visaCase.country} {visaCase.visa_type})</span>
                </h2>
                <span className="text-[9px] text-muted font-mono tracking-tight block mt-0.5">
                  ID: #{visaCase.id.substring(0, 8).toUpperCase()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:gap-3">
              <Link
                href={`/portal/${portalSlug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 lg:py-1.5 border border-m-blue-light bg-m-blue-light/10 text-[10px] lg:text-[9px] font-bold uppercase tracking-wider text-white hover:bg-m-blue-light hover:text-black transition-colors"
                style={{ borderRadius: '0px' }}
              >
                <span>Applicant Portal ↗</span>
              </Link>

              <button
                onClick={handleDownloadCaseReport}
                className="inline-flex items-center gap-1.5 px-3 py-2 lg:py-1.5 border border-white bg-transparent text-[10px] lg:text-[9px] font-bold uppercase tracking-wider text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
                style={{ borderRadius: '0px' }}
              >
                <Download className="h-3 w-3" />
                <span>Export Report</span>
              </button>

              <div className="flex items-center gap-2 bg-surface-card border border-hairline px-2.5 py-1">
                <span className="text-[8px] text-muted font-bold uppercase tracking-widest">STATUS:</span>
                <select
                  value={visaCase.status}
                  onChange={(e) => handleCaseStatusChange(e.target.value as any)}
                  className="bg-transparent text-white text-[10px] font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                >
                  <option value="Documentation Pending" className="bg-surface-card text-white">Documentation Pending</option>
                  <option value="Under Review" className="bg-surface-card text-white">Under Review</option>
                  <option value="Ready for Submission" className="bg-surface-card text-white">Ready for Submission</option>
                  <option value="Submitted" className="bg-surface-card text-white">Submitted</option>
                  <option value="Approved" className="bg-surface-card text-white">Approved</option>
                  <option value="Rejected" className="bg-surface-card text-white">Rejected</option>
                  <option value="Closed" className="bg-surface-card text-white">Closed</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* The M Signature Tricolor Divider */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Workspace Panels */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-visible lg:overflow-hidden min-h-0">

          {/* Left Column - Controls/Tabs */}
          <div className="w-full lg:w-[450px] border-b lg:border-b-0 lg:border-r border-hairline flex flex-col lg:overflow-hidden bg-surface-soft/30 flex-shrink-0">
            {/* Tab navigation - Underline style */}
            <div className="flex border-b border-hairline bg-surface-soft">
              <button
                onClick={() => setActiveTab('checklist')}
                className={`flex-1 py-4 text-center text-[10px] font-bold uppercase tracking-widest border-b-2 transition-all focus-ring-bmw ${
                  activeTab === 'checklist'
                    ? 'border-white text-white'
                    : 'border-transparent text-muted hover:text-white'
                }`}
                style={{ borderRadius: '0px' }}
              >
                Checklist
              </button>
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-4 text-center text-[10px] font-bold uppercase tracking-widest border-b-2 transition-all focus-ring-bmw ${
                  activeTab === 'overview'
                    ? 'border-white text-white'
                    : 'border-transparent text-muted hover:text-white'
                }`}
                style={{ borderRadius: '0px' }}
              >
                Notes & Logs
              </button>
              <button
                onClick={() => setActiveTab('ai_analysis')}
                className={`flex-1 py-4 text-center text-[10px] font-bold uppercase tracking-widest border-b-2 transition-all focus-ring-bmw ${
                  activeTab === 'ai_analysis'
                    ? 'border-white text-white'
                    : 'border-transparent text-muted hover:text-white'
                }`}
                style={{ borderRadius: '0px' }}
              >
                AI Analysis
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-6 min-h-0">
              
              {activeTab === 'checklist' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 font-display">Required Documents Checklist</h3>
                  
                  <div className="space-y-2">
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
                          className={`border p-4 cursor-pointer transition-colors duration-100 ${
                            isSelected
                              ? 'border-white bg-surface-card'
                              : 'border-hairline bg-surface-soft/60 hover:border-muted'
                          }`}
                          style={{ borderRadius: '0px' }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {/* Icon box - sharp */}
                              <div
                                className={`h-8 w-8 border flex items-center justify-center ${
                                  item.status === 'Approved'
                                    ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                                    : item.status === 'Uploaded' || item.status === 'Under Review'
                                    ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                                    : 'bg-surface-card text-muted border-hairline'
                                }`}
                              >
                                {item.status === 'Approved' ? (
                                  <CheckCircle2 className="h-4.5 w-4.5" />
                                ) : (
                                  <FileText className="h-4.5 w-4.5" />
                                )}
                              </div>
                              
                              <div>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wide">{item.document_name}</h4>
                                <span className="text-[10px] text-muted font-mono">
                                  {docRecord ? `UPLOADED: ${new Date(docRecord.uploaded_at).toLocaleDateString()}` : 'MISSING FILE'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {!docRecord && (
                                <button
                                  type="button"
                                  disabled={uploading}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedDocType(item.document_name);
                                    handleUploadSimulate(item.document_name);
                                  }}
                                  className="px-2.5 py-1 bg-white hover:bg-white/90 text-black border border-white text-[8px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
                                  style={{ borderRadius: '0px' }}
                                >
                                  {uploading && selectedDocType === item.document_name ? 'Scanning...' : 'Upload Scan'}
                                </button>
                              )}
                              <span
                                className={`text-[9px] px-2 py-0.5 font-bold uppercase tracking-wider border ${
                                  item.status === 'Approved'
                                    ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                                    : item.status === 'Under Review'
                                    ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                                    : item.status === 'Uploaded'
                                    ? 'bg-white/5 text-white border-white/20'
                                    : 'bg-m-red/5 text-m-red border-m-red/20'
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>
                          </div>

                          {/* Quick Actions (Simulate file upload) */}
                          {isSelected && (
                            <div className="space-y-3 mt-4 pt-4 border-t border-hairline" onClick={(e) => e.stopPropagation()}>
                              {/* SaaS Details Preview */}
                              <div className="text-[10px] space-y-2 text-muted uppercase">
                                <div className="grid grid-cols-2 gap-2 font-mono">
                                  <div>
                                    <span className="text-[8px] text-muted block">MANDATORY</span>
                                    <span className={`font-bold ${item.mandatory === 'Yes' ? 'text-m-red' : 'text-white'}`}>{item.mandatory || 'NO'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] text-muted block">FORMAT</span>
                                    <span className="text-white font-bold">{item.document_format || 'PDF'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] text-muted block">VALIDITY</span>
                                    <span className="text-white font-bold">{item.validity_period || 'N/A'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[8px] text-muted block">VERIFICATION</span>
                                    <span className="text-white font-bold">{item.verification_required || 'NO'}</span>
                                  </div>
                                </div>
                                {item.conditional_requirement && (
                                  <div>
                                    <span className="text-[8px] text-muted block">CONDITIONAL REQUIREMENT</span>
                                    <span className="text-white font-light normal-case">{item.conditional_requirement}</span>
                                  </div>
                                )}
                                {item.embassy_notes && (
                                  <div>
                                    <span className="text-[8px] text-muted block">EMBASSY NOTES</span>
                                    <span className="text-white font-light normal-case block leading-normal bg-canvas/30 p-2 border border-hairline/30">{item.embassy_notes}</span>
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-1 gap-2 border-t border-hairline/40 pt-3">
                                {item.template_available === 'Yes' && (
                                  <a
                                    href="#"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      alert(`[DOWNLOAD] Retrieving official Form Template for: ${item.document_name} (${item.country} Visa authority).`);
                                    }}
                                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 border border-hairline hover:border-white text-[10px] font-bold uppercase tracking-widest text-muted hover:text-white transition-colors duration-150 cursor-pointer"
                                    style={{ borderRadius: '0px' }}
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    Download Form Template
                                  </a>
                                )}
                                
                                {!docRecord ? (
                                  <button
                                    type="button"
                                    disabled={uploading}
                                    onClick={() => handleUploadSimulate(item.document_name)}
                                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 border border-white text-[10px] font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 cursor-pointer"
                                    style={{ borderRadius: '0px' }}
                                  >
                                    <UploadCloud className="h-4 w-4 text-m-blue-light" />
                                    {uploading && selectedDocType === item.document_name ? 'Processing OCR...' : 'Upload Document'}
                                  </button>
                                ) : (
                                  <div className="flex w-full items-center gap-2">
                                    <label className="text-[9px] text-muted uppercase font-bold tracking-wider">STATUS CHECK:</label>
                                    <select
                                      value={item.status}
                                      onChange={(e) => handleChecklistStatusChange(item.id, e.target.value as any)}
                                      className="flex-1 bg-surface-card border border-hairline text-white text-[11px] font-bold uppercase tracking-wider px-2 py-1 focus:outline-none cursor-pointer"
                                      style={{ borderRadius: '0px' }}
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
                  {/* Info Card */}
                  <div className="bg-surface-card border border-hairline p-4 space-y-3" style={{ borderRadius: '0px' }}>
                    <h3 className="text-[10px] font-bold text-muted uppercase tracking-widest border-b border-hairline pb-2">Applicant Metadata</h3>
                    <div className="text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted">NAME:</span>
                        <span className="text-white font-bold uppercase tracking-wider">{applicant.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">PASSPORT:</span>
                        <span className="text-white font-mono font-bold">{applicant.passport_number}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">DOB:</span>
                        <span className="text-white font-mono">{applicant.dob}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">EXPECTED TRAVEL:</span>
                        <span className="text-white font-mono">{visaCase.travel_date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Travel History & prior cases */}
                  {(() => {
                    const applicantCases = allCases.filter(c => c.applicant_id === applicant.id);
                    return (
                      <div className="space-y-4">
                        {/* Internal Case History */}
                        <div className="bg-surface-card border border-hairline p-4 space-y-3" style={{ borderRadius: '0px' }}>
                          <h3 className="text-[10px] font-bold text-muted uppercase tracking-widest border-b border-hairline pb-2 flex items-center justify-between">
                            <span>INTERNAL EASY VISA CASE RECORD</span>
                            <span className="bg-m-blue-light/10 text-m-blue-light px-1.5 py-0.5 border border-m-blue-light/20 text-[8.5px] font-mono">
                              {applicantCases.length} CASE(S)
                            </span>
                          </h3>
                          <div className="space-y-2">
                            {applicantCases.map((ac) => (
                              <div key={ac.id} className={`flex items-center justify-between p-2.5 border text-xs font-mono bg-surface-soft/40 ${ac.id === visaCase.id ? 'border-white' : 'border-hairline'}`}>
                                <div>
                                  <span className="font-bold text-white uppercase">{ac.country}</span>
                                  <span className="text-[9.5px] text-muted block uppercase mt-0.5">{ac.visa_type} Visa • ID: #{ac.id.substring(0,8).toUpperCase()}</span>
                                </div>
                                <span className={`text-[9px] px-2 py-0.5 border font-bold uppercase tracking-wider ${
                                  ac.status === 'Approved'
                                    ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                                    : ac.status === 'Rejected'
                                    ? 'bg-rose-500/5 text-rose-400 border-rose-500/20'
                                    : ac.status === 'Under Review'
                                    ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                                    : 'bg-amber-500/5 text-amber-400 border-amber-500/20'
                                }`}>
                                  {ac.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Travel History Builder - External Visas */}
                        <div className="bg-surface-card border border-hairline p-4 space-y-3" style={{ borderRadius: '0px' }}>
                          <h3 className="text-[10px] font-bold text-muted uppercase tracking-widest border-b border-hairline pb-2 flex items-center justify-between">
                            <span>COMPLETED TRAVEL HISTORY BUILDER</span>
                            <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 border border-emerald-500/20 text-[8.5px] font-mono">
                              {travelRecords.length} RECORD(S)
                            </span>
                          </h3>
                          {travelRecords.length === 0 ? (
                            <p className="text-xs text-muted italic font-light">No external travel records logged.</p>
                          ) : (
                            <div className="space-y-2">
                              {travelRecords.map((tr) => (
                                <div key={tr.id} className="flex items-center justify-between p-2.5 border border-hairline bg-surface-soft/40 text-xs font-mono">
                                  <div>
                                    <span className="font-bold text-white uppercase">{tr.country}</span>
                                    <span className="text-[9.5px] text-muted block mt-0.5">
                                      DATES: {tr.entry_date} TO {tr.exit_date}
                                    </span>
                                  </div>
                                  <span className="text-[9.5px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 font-bold uppercase">
                                    {tr.visa_type} (USED)
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Add Notes */}
                  <form onSubmit={handleAddNote} className="space-y-2">
                    <label className="block text-[10px] font-bold text-muted uppercase tracking-widest">Log Case Remark</label>
                    <textarea
                      rows={3}
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Enter telemetric notes or follow-up logs..."
                      className="w-full bg-surface-card border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw resize-none"
                      style={{ borderRadius: '0px' }}
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 border border-white text-[10px] font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150"
                      style={{ borderRadius: '0px' }}
                    >
                      COMMIT REMARK
                    </button>
                  </form>

                  {/* Notes Timeline */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest">Case Activity Logs</h4>
                    {notes.length === 0 ? (
                      <p className="text-xs text-muted italic font-light">No activity logs recorded.</p>
                    ) : (
                      <div className="space-y-2">
                        {notes.map((n) => (
                          <div key={n.id} className="bg-surface-soft border border-hairline p-3.5 space-y-1.5" style={{ borderRadius: '0px' }}>
                            <div className="flex justify-between text-[9px] font-bold text-muted uppercase tracking-wider">
                              <span>OPERATOR: {n.created_by === 'u1' ? 'Priya' : 'Amit'}</span>
                              <span className="font-mono">{new Date(n.created_at).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-white leading-relaxed font-light uppercase tracking-wide">{n.note}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Chronological System Audit Trail */}
                  <div className="space-y-3 pt-4 border-t border-hairline">
                    <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest">System Audit Trail</h4>
                    {auditLogs.length === 0 ? (
                      <p className="text-xs text-muted italic font-light">No audit events recorded.</p>
                    ) : (
                      <div className="space-y-2 font-mono text-[10px]">
                        {auditLogs.map((log) => {
                          let typeColor = 'text-white border-white/20 bg-white/5';
                          if (log.event_type === 'ai_flagged') typeColor = 'text-m-red border-m-red/20 bg-m-red/5';
                          else if (log.event_type === 'ocr_approved') typeColor = 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
                          else if (log.event_type === 'correction_requested') typeColor = 'text-amber-400 border-amber-500/20 bg-amber-500/5';
                          else if (log.event_type === 'document_uploaded') typeColor = 'text-m-blue-light border-m-blue-light/20 bg-m-blue-light/5';

                          return (
                            <div key={log.id} className="border border-hairline bg-surface-soft p-2.5 flex items-start gap-3" style={{ borderRadius: '0px' }}>
                              <span className={`px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider border ${typeColor} flex-shrink-0`}>
                                {log.event_type.replace('_', ' ')}
                              </span>
                              <div className="flex-1 space-y-1">
                                <p className="text-white uppercase font-light leading-normal">{log.description}</p>
                                <div className="flex justify-between text-[8px] text-muted uppercase tracking-wider font-bold">
                                  <span>BY: {log.performed_by}</span>
                                  <span>{new Date(log.created_at).toLocaleString()}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'ai_analysis' && (() => {
                // Calculate dynamic validation results from database states
                const passportDoc = documents.find(d => d.document_type === 'Passport');
                const statementDoc = documents.find(d => d.document_type === 'Bank Statement');

                // passportExts / statementExts are surfaced via cached state populated by useEffect.
                void passportDoc; void statementDoc;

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
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Critical', details: 'Passport document validity has expired.', resolution: 'Provide renewed passport.' });
                  } else if (nearExpiry) {
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Warning', details: 'Expires within 6 months of travel date.', resolution: 'Verify embassy guidelines.' });
                  } else {
                    rulesChecks.push({ name: 'Passport Expiry', status: 'Passed', details: `Valid until ${passportExpiryField}`, resolution: 'No action.' });
                  }
                } else {
                  rulesChecks.push({ name: 'Passport Expiry', status: 'Pending', details: 'Passport document missing or unapproved.', resolution: 'Upload Passport.' });
                }

                // 2. Name Mismatch check
                if (passportNameField && bankHolderField) {
                  const similarity = getNameSimilarity(passportNameField, bankHolderField);
                  if (similarity < 85) {
                    rulesChecks.push({
                      name: 'Name Mismatch Check',
                      status: 'Warning',
                      details: `Similarity index is ${similarity}% (Passport: "${passportNameField}", Statement: "${bankHolderField}").`,
                      resolution: 'Provide official affidavit or name matching certificate.'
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
                    details: 'Awaiting passport and statement OCR values.',
                    resolution: 'Upload and approve both files.'
                  });
                }

                // 3. Statement Stale Check
                if (statementDoc) {
                  const isStale = isStatementStale(statementDoc.uploaded_at);
                  if (isStale) {
                    rulesChecks.push({ name: 'Statement Recency', status: 'Warning', details: 'Statement age is older than 30 days.', resolution: 'Request fresh statement.' });
                  } else {
                    rulesChecks.push({ name: 'Statement Recency', status: 'Passed', details: 'Statement is within 30 days of submission.', resolution: 'No action.' });
                  }
                } else {
                  rulesChecks.push({ name: 'Statement Recency', status: 'Pending', details: 'Bank statement missing.', resolution: 'Upload Bank Statement.' });
                }

                // 4. Large Deposit Spike Check
                if (bankAvgField && bankClsField) {
                  const avg = parseFloat(bankAvgField);
                  const cls = parseFloat(bankClsField);
                  if (cls > (avg * 2)) {
                    rulesChecks.push({
                      name: 'Deposit Spike Check',
                      status: 'Warning',
                      details: `Closing balance (${bankClsField}) is double the average (${bankAvgField}).`,
                      resolution: 'Flagged for unexplained lump-sum deposits. Verify source.'
                    });
                  } else {
                    rulesChecks.push({
                      name: 'Deposit Spike Check',
                      status: 'Passed',
                      details: 'No unexplained transaction spikes detected.',
                      resolution: 'No action.'
                    });
                  }
                } else {
                  rulesChecks.push({
                    name: 'Deposit Spike Check',
                    status: 'Pending',
                    details: 'Awaiting average and closing statement figures.',
                    resolution: 'Upload and approve Bank Statement.'
                  });
                }

                // Compute aggregate risk
                let riskScore = 'Low';
                let riskColorClass = 'bg-emerald-500/5 text-emerald-400 border border-emerald-500/20';
                
                const hasCritical = rulesChecks.some(c => c.status === 'Critical');
                const hasWarning = rulesChecks.some(c => c.status === 'Warning');

                if (hasCritical) {
                  riskScore = 'Critical';
                  riskColorClass = 'bg-m-red/5 text-m-red border border-m-red/20';
                } else if (hasWarning) {
                  const warningsCount = rulesChecks.filter(c => c.status === 'Warning').length;
                  riskScore = warningsCount >= 2 ? 'High' : 'Medium';
                  riskColorClass = warningsCount >= 2
                    ? 'bg-m-red/5 text-m-red border border-m-red/20'
                    : 'bg-amber-500/5 text-amber-400 border-amber-500/20';
                }

                return (
                  <div className="space-y-6">
                    {/* Risk Badge Card */}
                    <div className="bg-surface-card border border-hairline p-5 flex items-center justify-between" style={{ borderRadius: '0px' }}>
                      <div>
                        <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest">AI Case Risk Analysis</h4>
                        <div className="text-xs text-muted mt-1 uppercase font-light">
                          Based on {rulesChecks.filter(c => c.status !== 'Passed' && c.status !== 'Pending').length} active telemetry flags.
                        </div>
                      </div>
                      <span className={`px-4 py-2 font-display text-xs font-bold uppercase tracking-widest border ${riskColorClass}`}>
                        {riskScore} Risk
                      </span>
                    </div>

                    {/* Firecrawl Deep Verification Console */}
                    <div className="bg-surface-card border border-hairline p-5 space-y-4" style={{ borderRadius: '0px' }}>
                      <div className="flex justify-between items-center border-b border-hairline pb-3">
                        <div>
                          <h4 className="text-[10px] font-bold text-m-blue-light uppercase tracking-widest flex items-center gap-1.5">
                            <Cpu className={`h-3.5 w-3.5 ${firecrawlState !== 'idle' && firecrawlState !== 'completed' ? 'animate-pulse text-m-red' : 'text-m-blue-light'}`} />
                            FIRECRAWL DEEP SCAN AGENT
                          </h4>
                          <span className="text-xs font-display font-bold text-white uppercase tracking-wider mt-1 block">
                            Business Host Company Verification
                          </span>
                        </div>
                        <span className={`text-[8.5px] px-2 py-0.5 border font-bold uppercase tracking-wider ${
                          firecrawlState === 'completed'
                            ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                            : firecrawlState !== 'idle'
                            ? 'bg-m-blue-dark/5 text-m-blue-light border-m-blue-dark/20 animate-pulse'
                            : 'bg-surface-soft text-muted border-hairline'
                        }`}>
                          {firecrawlState === 'idle' ? 'STANDBY' : firecrawlState === 'completed' ? 'SCAN COMPLETE' : 'RUNNING AGENT'}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-[9px] font-bold text-muted uppercase tracking-widest mb-1.5">Target Host Company</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              disabled={firecrawlState !== 'idle'}
                              value={hostCompany}
                              onChange={(e) => setHostCompany(e.target.value)}
                              placeholder="e.g. SAP Deutschland SE"
                              className="flex-1 bg-surface-soft border border-hairline px-3 py-2 text-xs uppercase text-white focus:outline-none focus:border-white focus-ring-bmw font-mono"
                              style={{ borderRadius: '0px' }}
                            />
                            {firecrawlState === 'idle' && (
                              <button
                                onClick={runFirecrawlVerification}
                                className="px-4 py-2 bg-white hover:bg-white/90 text-black text-[10px] font-bold uppercase tracking-widest transition-colors duration-150 cursor-pointer"
                                style={{ borderRadius: '0px' }}
                              >
                                INITIATE SCAN
                              </button>
                            )}
                          </div>
                        </div>

                        {firecrawlState !== 'idle' && (
                          <div className="space-y-2">
                            <span className="block text-[8px] font-bold text-muted uppercase tracking-widest font-mono">Agent Operation Terminal Logs:</span>
                            <div className="font-mono text-[9.5px] bg-canvas p-3 border border-hairline h-36 overflow-y-auto space-y-1.5 select-text">
                              {firecrawlLogs.map((log, i) => {
                                let logColor = 'text-body font-light';
                                if (log.startsWith('[SUCCESS]')) logColor = 'text-emerald-400 font-semibold';
                                else if (log.startsWith('[SEARCHING]') || log.startsWith('[SCRAPING]') || log.startsWith('[RETRIEVING]')) logColor = 'text-m-blue-light';
                                else if (log.startsWith('[COMPLETE]')) logColor = 'text-emerald-400 font-bold';

                                return (
                                  <div key={i} className={`leading-normal ${logColor}`}>
                                    {log}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        
                        {firecrawlState === 'completed' && (
                          <div className="bg-emerald-500/5 border border-emerald-500/20 p-3 text-[10px] leading-relaxed text-body-strong uppercase font-mono">
                            <span className="text-emerald-400 font-bold block mb-1">✓ VERIFICATION DATA POPULATED IN DATA CENTER</span>
                            Extracted corporate details, trade license, and verified invitation from HR Lead. Injected 2 documents (Host Company Invitation & Trade License) under applicant checklist. Files auto-approved.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* AI Refusal Analyst Card */}
                    <div className="bg-surface-card border border-hairline p-5 space-y-4" style={{ borderRadius: '0px' }}>
                      <div className="flex justify-between items-center border-b border-hairline pb-3">
                        <div>
                          <h4 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                            <ShieldAlert className={`h-3.5 w-3.5 ${refusalFileUploading ? 'animate-pulse text-m-red' : 'text-amber-400'}`} />
                            AI REFUSAL ANALYST
                          </h4>
                          <span className="text-xs font-display font-bold text-white uppercase tracking-wider mt-1 block">
                            Refusal Letter Extraction &amp; Remedy Engine
                          </span>
                        </div>
                        <span className={`text-[8.5px] px-2 py-0.5 border font-bold uppercase tracking-wider ${
                          refusalReport
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : refusalFileUploading
                            ? 'bg-m-blue-dark/5 text-m-blue-light border-m-blue-dark/20 animate-pulse'
                            : 'bg-surface-soft text-muted border-hairline'
                        }`}>
                          {refusalReport ? 'ANALYSIS READY' : refusalFileUploading ? 'SCANNING...' : 'STANDBY'}
                        </span>
                      </div>

                      <div className="space-y-3">
                        <p className="text-[10px] text-muted font-light uppercase tracking-wide leading-relaxed">
                          Upload a prior visa refusal letter. The AI engine will extract refusal grounds, identify correctable vulnerabilities, and generate a targeted remedy checklist.
                        </p>

                        {!refusalReport && (
                          <button
                            onClick={runRefusalAnalysisSimulate}
                            disabled={refusalFileUploading}
                            className="w-full inline-flex items-center justify-center gap-2 px-3 py-3 border border-amber-500/40 bg-amber-500/5 text-amber-400 hover:bg-amber-500/15 hover:border-amber-400 text-[10px] font-bold uppercase tracking-widest transition-colors duration-150 cursor-pointer disabled:opacity-50"
                            style={{ borderRadius: '0px' }}
                          >
                            {refusalFileUploading ? (
                              <>
                                <ScanLine className="h-4 w-4 animate-pulse" />
                                Extracting Refusal Data...
                              </>
                            ) : (
                              <>
                                <UploadCloud className="h-4 w-4" />
                                Upload Refusal Letter &amp; Analyse
                              </>
                            )}
                          </button>
                        )}

                        {refusalReport && (
                          <div className="space-y-4">
                            {/* Refusal Reason Block */}
                            <div className="bg-m-red/5 border border-m-red/20 p-3 space-y-1.5">
                              <span className="text-[9px] font-bold text-m-red uppercase tracking-widest block">EXTRACTED REFUSAL GROUND</span>
                              <p className="text-xs text-white font-light leading-relaxed uppercase tracking-wide">
                                {refusalReport.refusalReason}
                              </p>
                            </div>

                            {/* Vulnerabilities */}
                            <div className="space-y-2">
                              <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest block">IDENTIFIED VULNERABILITIES</span>
                              <div className="space-y-1.5">
                                {refusalReport.vulnerabilities.map((v: string, i: number) => (
                                  <div key={i} className="flex items-start gap-2.5 bg-surface-soft border border-hairline p-2.5">
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                                    <span className="text-[10px] text-body font-light uppercase tracking-wide leading-normal">{v}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Remedy Actions */}
                            <div className="space-y-2">
                              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">REMEDY ACTION PLAN</span>
                              <div className="space-y-1.5">
                                {refusalReport.remedyActions.map((r: string, i: number) => (
                                  <div key={i} className="flex items-start gap-2.5 bg-emerald-500/5 border border-emerald-500/20 p-2.5">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                                    <span className="text-[10px] text-body font-light uppercase tracking-wide leading-normal">{r}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Re-run button */}
                            <button
                              onClick={() => { setRefusalReport(null); }}
                              className="w-full text-center py-2 border border-hairline text-muted hover:border-white hover:text-white text-[9px] font-bold uppercase tracking-widest transition-colors duration-150 cursor-pointer"
                              style={{ borderRadius: '0px' }}
                            >
                              CLEAR &amp; RE-ANALYSE NEW LETTER
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rules Checklists */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest">Automated Telemetry Checks</h4>
                      
                      <div className="space-y-3">
                        {rulesChecks.map((rule) => (
                          <div key={rule.name} className="bg-surface-soft border border-hairline p-4 space-y-2" style={{ borderRadius: '0px' }}>
                            <div className="flex justify-between items-center">
                              <h5 className="text-xs font-bold text-white uppercase tracking-wider">{rule.name}</h5>
                              <span className={`text-[9px] px-2 py-0.5 border font-bold uppercase tracking-wider ${
                                rule.status === 'Passed'
                                  ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                                  : rule.status === 'Critical'
                                  ? 'bg-m-red/5 text-m-red border-m-red/20'
                                  : rule.status === 'Warning'
                                  ? 'bg-amber-500/5 text-amber-400 border-amber-500/20'
                                  : 'bg-surface-card text-muted border-hairline'
                              }`}>
                                {rule.status}
                              </span>
                            </div>
                            <p className="text-xs text-muted font-light uppercase tracking-wide leading-relaxed">{rule.details}</p>
                            {rule.status !== 'Passed' && (
                              <div className="text-[9px] text-m-blue-light bg-surface-card p-2.5 border border-hairline font-bold uppercase tracking-wide">
                                <span className="text-white block mb-0.5">RESOLUTION RULE:</span> {rule.resolution}
                              </div>
                            )}
                            {rule.status !== 'Passed' && rule.status !== 'Pending' && (
                              <button
                                onClick={() => {
                                  setCorrectionRule(rule);
                                  setShowCorrectionModal(true);
                                }}
                                className="mt-2 w-full text-center py-2 border border-m-red bg-transparent text-m-red hover:bg-m-red hover:text-white text-[9px] font-bold uppercase tracking-widest transition-all duration-150 cursor-pointer"
                                style={{ borderRadius: '0px' }}
                              >
                                REQUEST CORRECTION
                              </button>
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
          <div className="flex-1 p-6 overflow-hidden bg-canvas">
            <DocumentViewer
              fileUrl={previewUrl}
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

      {/* Correction Request Modal */}
      {showCorrectionModal && correctionRule && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-[600px] bg-surface-card border border-white text-white p-6 space-y-6 relative" style={{ borderRadius: '0px' }}>
            <div className="absolute top-2 right-4 flex h-3 w-6 flex-col">
              <div className="flex-1 bg-m-blue-light"></div>
              <div className="flex-1 bg-m-blue-dark"></div>
              <div className="flex-1 bg-m-red"></div>
            </div>

            <div>
              <h3 className="text-sm font-display font-bold uppercase tracking-wider text-white">
                Compile Correction Request
              </h3>
              <p className="text-[10px] text-muted uppercase mt-1">
                Rule triggered: {correctionRule.name}
              </p>
            </div>

            <div className="m-stripe w-full"></div>

            <div className="space-y-4">
              {/* Recipient Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[9px] text-muted uppercase block font-bold">Applicant Email</span>
                  <div className="bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white select-text">
                    {applicant.email}
                  </div>
                </div>
                <div>
                  <span className="text-[9px] text-muted uppercase block font-bold">Applicant Phone</span>
                  <div className="bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white select-text">
                    {applicant.phone}
                  </div>
                </div>
              </div>

              {/* Channels Selector */}
              <div className="flex items-center gap-6">
                <span className="text-[9px] text-muted uppercase font-bold">Notification Channels:</span>
                <label className="flex items-center gap-2 text-[10px] font-bold uppercase cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendChannels.email}
                    onChange={(e) => setSendChannels({ ...sendChannels, email: e.target.checked })}
                    className="accent-white border-hairline bg-surface-soft mr-1.5"
                  />
                  Email
                </label>
                <label className="flex items-center gap-2 text-[10px] font-bold uppercase cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendChannels.sms}
                    onChange={(e) => setSendChannels({ ...sendChannels, sms: e.target.checked })}
                    className="accent-white border-hairline bg-surface-soft mr-1.5"
                  />
                  SMS
                </label>
              </div>

              {/* Email Fields */}
              {sendChannels.email && (
                <div className="space-y-2 border-t border-hairline pt-4">
                  <span className="text-[9px] text-m-blue-light uppercase font-bold block">Email Draft</span>
                  <div className="space-y-2">
                    <div>
                      <span className="text-[8px] text-muted uppercase block">Subject</span>
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw"
                        style={{ borderRadius: '0px' }}
                      />
                    </div>
                    <div>
                      <span className="text-[8px] text-muted uppercase block">Body</span>
                      <textarea
                        rows={6}
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw resize-none"
                        style={{ borderRadius: '0px' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {sendChannels.sms && (
                <div className="space-y-2 border-t border-hairline pt-4">
                  <span className="text-[9px] text-m-blue-light uppercase font-bold block">SMS Draft</span>
                  <div>
                    <span className="text-[8px] text-muted uppercase block">Message</span>
                    <textarea
                      rows={2}
                      value={smsBody}
                      onChange={(e) => setSmsBody(e.target.value)}
                      className="w-full bg-surface-soft border border-hairline px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw resize-none"
                      style={{ borderRadius: '0px' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 border-t border-hairline pt-4">
              <button
                onClick={() => {
                  setShowCorrectionModal(false);
                  setCorrectionRule(null);
                }}
                className="px-4 py-2 border border-hairline text-[10px] font-bold uppercase tracking-widest text-muted hover:text-white bg-transparent transition-colors duration-150 cursor-pointer"
                style={{ borderRadius: '0px' }}
              >
                Cancel
              </button>
              <button
                disabled={!sendChannels.email && !sendChannels.sms}
                onClick={handleSendCorrectionRequest}
                className="px-4 py-2 border border-white text-[10px] font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 cursor-pointer disabled:opacity-50"
                style={{ borderRadius: '0px' }}
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
