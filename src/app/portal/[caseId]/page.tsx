'use client';

import React, { useState, useEffect } from 'react';
import type { VisaCase, Applicant, ChecklistItem, DocumentRecord } from '@/lib/db';
import { getDocumentsForCountryPure } from '@/lib/visa-templates';
import { FileText, CheckCircle2, AlertTriangle, UploadCloud, ArrowLeft, Loader2, Sparkles, Check } from 'lucide-react';
import Link from 'next/link';

export default function PortalUploadPage({ params }: { params: Promise<{ caseId: string }> }) {
  const resolvedParams = React.use(params);
  const caseId = resolvedParams.caseId;
  const [visaCase, setVisaCase] = useState<VisaCase | null>(null);
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Simulation states
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [pipelineState, setPipelineState] = useState<'idle' | 'uploading' | 'scanning' | 'verifying' | 'success'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);

  const loadAll = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/cases/${caseId}`);
      if (!res.ok) throw new Error('Failed to fetch case details');
      const data = await res.json();
      if (data.success) {
        setVisaCase(data.case);
        setApplicant(data.applicant);
        setChecklist(data.checklist || []);
        setDocuments(data.documents || []);
        setNotFound(false);
      } else {
        setNotFound(true);
      }
    } catch (err) {
      console.error('Error loading portal data:', err);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (applicant && visaCase) {
      document.title = `${applicant.name} Upload Portal | Easy Visa`;
    } else {
      document.title = 'Applicant Document Upload Portal | Easy Visa';
    }
  }, [applicant, visaCase]);

  const handleUploadSimulate = (item: ChecklistItem) => {
    if (!visaCase || !applicant) return;

    // Create file input dynamically to prompt for real file upload
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'application/pdf,image/png,image/jpeg,image/webp';
    
    fileInput.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;

      setUploadingItemId(item.id);
      setPipelineState('uploading');
      setUploadProgress(15);

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('case_id', visaCase.id);
        formData.append('document_type', item.document_name);

        // 1. Upload to Supabase Storage and database
        const res = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Upload failed');
        }

        setUploadProgress(50);
        setPipelineState('scanning');

        const data = await res.json();
        const doc = data.document;

        if (!doc) {
          setUploadingItemId(null);
          setPipelineState('idle');
          setUploadProgress(0);
          return;
        }

        setUploadProgress(75);
        setPipelineState('verifying');

        // 2. Trigger real OCR parsing route
        await fetch('/api/ocr/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentId: doc.id,
            documentType: item.document_name,
            fileUrl: doc.file_url,
          }),
        }).catch((err) => console.error('OCR Extraction error:', err));

        // 3. Add an audit log
        await fetch(`/api/cases/${visaCase.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'add_audit_log',
            eventType: 'document_uploaded',
            description: `Uploaded ${item.document_name}: ${file.name} (via Portal)`,
            performedBy: `Applicant (${applicant.name})`,
          }),
        });

        setUploadProgress(100);
        setPipelineState('success');
        
        await loadAll();

        setTimeout(() => {
          setUploadingItemId(null);
          setPipelineState('idle');
          setUploadProgress(0);
        }, 1500);

      } catch (err: any) {
        alert(`Upload error: ${err.message}`);
        setUploadingItemId(null);
        setPipelineState('idle');
        setUploadProgress(0);
      }
    };

    fileInput.click();
  };

  if (loading || (!visaCase && !notFound)) {
    return (
      <div className="flex bg-canvas min-h-screen text-body font-sans select-none flex-col items-center pb-12">
        <div className="w-full h-48 bg-surface-soft animate-pulse" />
        <div className="m-stripe w-full" />
        <div className="w-full max-w-3xl p-6 space-y-4">
          <div className="h-8 w-2/3 bg-surface-card animate-pulse" />
          <div className="h-4 w-1/3 bg-surface-soft animate-pulse" />
          <div className="space-y-3 mt-6">
            <div className="h-20 bg-surface-card animate-pulse" />
            <div className="h-20 bg-surface-card animate-pulse" />
            <div className="h-20 bg-surface-card animate-pulse" />
          </div>
          <div className="text-center text-muted uppercase tracking-widest font-light text-[10px] pt-4">
            Loading portal…
          </div>
        </div>
      </div>
    );
  }

  if (!visaCase || !applicant) {
    return (
      <div className="flex bg-canvas min-h-screen text-body items-center justify-center font-sans">
        <div className="text-center">
          <div className="text-muted uppercase tracking-widest font-light text-xs mb-3">Case details not found.</div>
          <Link href="/" className="inline-flex items-center px-4 py-2 border border-white text-xs font-bold uppercase tracking-widest text-white hover:bg-white hover:text-black transition-colors">
            Home
          </Link>
        </div>
      </div>
    );
  }

  // Get country requirement info
  const checkListInfo = getDocumentsForCountryPure(visaCase.country);

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none flex-col items-center pb-12">
      {/* Top Header Banner */}
      <div className="relative w-full h-48 bg-surface-soft/60 overflow-hidden flex-shrink-0 flex items-center justify-center border-b border-hairline/60">
        {/* Custom tech pattern instead of racetrack */}
        <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#3c3c3c_1px,transparent_1px)] [background-size:20px_20px]"></div>
        <div className="absolute top-0 right-0 w-[400px] h-full bg-gradient-to-l from-m-blue-dark/5 to-transparent blur-md"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/60 to-transparent"></div>
        
        <div className="relative z-10 text-center space-y-2 max-w-4xl px-6">
          <span className="text-[10px] text-m-blue-light font-bold uppercase tracking-widest font-display block">SECURE DOCUMENT CONFIGURATOR</span>
          <h1 className="text-xl md:text-2xl font-display font-bold text-white uppercase tracking-wider leading-none">
            APPLICANT UPLOAD PORTAL
          </h1>
          <p className="text-xs text-muted uppercase tracking-wide font-light max-w-lg mx-auto">
            Upload requirements for your {visaCase.country} {visaCase.visa_type} Visa. Tracks verification status in real time.
          </p>
        </div>

        {/* Brand Accent */}
        <div className="absolute top-4 right-6 flex h-3.5 w-8 flex-col opacity-60">
          <div className="flex-1 bg-m-blue-light"></div>
          <div className="flex-1 bg-m-blue-dark"></div>
          <div className="flex-1 bg-amber-500"></div>
        </div>
      </div>

      {/* M Divider */}
      <div className="m-stripe w-full"></div>

      {/* Applicant Info Section */}
      <div className="w-full max-w-3xl px-6 mt-8">
        <div className="bg-surface-card border border-hairline p-5 flex flex-col md:flex-row justify-between gap-4" style={{ borderRadius: '0px' }}>
          <div className="space-y-1">
            <span className="text-[9px] text-muted font-bold uppercase tracking-wider block">APPLICANT:</span>
            <span className="text-sm font-bold text-white uppercase tracking-wide">{applicant.name}</span>
            <span className="text-xs text-muted font-mono block">Passport: {applicant.passport_number}</span>
          </div>
          <div className="space-y-1 md:text-right">
            <span className="text-[9px] text-muted font-bold uppercase tracking-wider block">CASE FILE:</span>
            <span className="text-xs font-bold text-m-blue-light uppercase block">#{visaCase.id.substring(0, 8).toUpperCase()}</span>
            <span className="text-[10px] text-white uppercase tracking-wider border border-hairline px-2 py-0.5 inline-block">
              {visaCase.status}
            </span>
          </div>
        </div>
      </div>

      {/* Upload Checklist */}
      <div className="w-full max-w-3xl px-6 mt-6 space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-display">Required Document Uploads</h3>
        
        <div className="space-y-2">
          {checklist.map((item) => {
            const isUploading = uploadingItemId === item.id;
            const isCritical = checkListInfo.mostImportant.includes(item.document_name);
            const docRecord = documents.find(d => d.document_type === item.document_name);

            return (
              <div
                key={item.id}
                className={`border p-4 bg-surface-soft transition-all duration-150 ${
                  isUploading ? 'border-white bg-surface-card' : 'border-hairline hover:border-muted'
                }`}
                style={{ borderRadius: '0px' }}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {/* Icon indicator */}
                    <div
                      className={`h-8 w-8 border flex items-center justify-center flex-shrink-0 ${
                        item.status === 'Approved'
                          ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                          : item.status === 'Under Review' || item.status === 'Uploaded'
                          ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                          : item.status === 'Rejected'
                          ? 'bg-m-red/5 text-m-red border-m-red/20'
                          : 'bg-surface-card text-muted border-hairline'
                      }`}
                    >
                      {item.status === 'Approved' ? (
                        <CheckCircle2 className="h-4.5 w-4.5" />
                      ) : (
                        <FileText className="h-4.5 w-4.5" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wide">{item.document_name}</h4>
                        {item.mandatory === 'Yes' && (
                          <span className="text-[8px] bg-m-red/10 text-m-red border border-m-red/20 px-1 py-0.5 font-bold uppercase tracking-widest">
                            MANDATORY
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] text-muted uppercase tracking-wide leading-relaxed">
                        {item.status === 'Approved'
                          ? 'Verified document approved by case officer.'
                          : item.status === 'Rejected'
                          ? 'Correction requested. Click upload to replace.'
                          : item.status === 'Under Review' || item.status === 'Uploaded'
                          ? 'Document uploaded. Running verification protocols.'
                          : 'Please upload a clear scan of the required document.'}
                      </p>

                      {/* SaaS Details Badge Row */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[9px] uppercase font-mono text-muted">
                        <div>
                          MANDATORY: <span className={item.mandatory === 'Yes' ? 'text-m-red font-bold' : 'text-white'}>{item.mandatory || 'No'}</span>
                        </div>
                        <span className="text-hairline">•</span>
                        <div>
                          FORMAT: <span className="text-white font-bold">{item.document_format || 'PDF'}</span>
                        </div>
                        <span className="text-hairline">•</span>
                        <div>
                          VALIDITY: <span className="text-white">{item.validity_period || 'N/A'}</span>
                        </div>
                      </div>

                      {/* Embassy Notes Details */}
                      {item.embassy_notes && (
                        <div className="text-[9px] text-muted mt-1.5 leading-relaxed bg-canvas/30 p-2 border border-hairline/30">
                          <span className="text-white font-mono font-bold uppercase block mb-0.5">Embassy Instructions:</span>
                          <span className="font-light normal-case">{item.embassy_notes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right side controls */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {isUploading ? (
                      <div className="flex flex-col items-end gap-1.5 w-48">
                        <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-white tracking-wider">
                          <Loader2 className="h-3 w-3 animate-spin text-m-blue-light" />
                          {pipelineState === 'uploading' && 'Uploading document...'}
                          {pipelineState === 'scanning' && `Scanning ${item.document_name}...`}
                          {pipelineState === 'verifying' && 'Verifying details...'}
                          {pipelineState === 'success' && 'Verified successfully!'}
                        </div>
                        {/* Custom progress bar */}
                        <div className="w-full h-1 bg-surface-card border border-hairline">
                          <div
                            className="h-full bg-white transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          ></div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[9px] px-2 py-0.5 font-bold uppercase tracking-wider border ${
                            item.status === 'Approved'
                              ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20'
                              : item.status === 'Under Review'
                              ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                              : item.status === 'Uploaded'
                              ? 'bg-white/5 text-white border-white/20'
                              : item.status === 'Rejected'
                              ? 'bg-m-red/5 text-m-red border-m-red/20'
                              : 'bg-surface-card text-muted border-hairline'
                          }`}
                        >
                          {item.status === 'Approved' ? 'VERIFIED' : item.status}
                        </span>

                        {item.status !== 'Approved' && item.status !== 'Under Review' && item.status !== 'Uploaded' && (
                          <button
                            onClick={() => handleUploadSimulate(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white text-[9px] font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 cursor-pointer"
                            style={{ borderRadius: '0px' }}
                          >
                            <UploadCloud className="h-3 w-3" />
                            UPLOAD SCAN
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
