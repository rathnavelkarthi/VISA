'use client';

import React from 'react';
import { FileText, Download, ShieldAlert, CheckCircle } from 'lucide-react';

interface DocumentViewerProps {
  fileUrl?: string;
  documentType?: string;
  ocrStatus?: string;
  reviewStatus?: string;
  ocrData?: Array<{ id: string; field_name: string; field_value: string; confidence_score: number }>;
  onValueChange?: (id: string, value: string) => void;
  onApprove?: () => void;
  role?: string;
}

export default function DocumentViewer({
  fileUrl,
  documentType = 'Passport',
  ocrStatus = 'pending',
  reviewStatus = 'pending',
  ocrData = [],
  onValueChange,
  onApprove,
  role = 'visa_officer',
}: DocumentViewerProps) {
  if (!fileUrl) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-900/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500">
        <FileText className="h-12 w-12 text-slate-650 mb-3" />
        <h3 className="text-slate-400 font-semibold mb-1">No Document Selected</h3>
        <p className="text-xs text-slate-500 max-w-xs">
          Select an uploaded checklist item to preview the file and review its OCR extractions.
        </p>
      </div>
    );
  }

  const isReviewer = role === 'document_reviewer' || role === 'admin';

  return (
    <div className="h-full flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      {/* Viewer Header */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-200 text-sm flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
            {documentType} Preview
          </h3>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate max-w-sm">
            URL: {fileUrl}
          </p>
        </div>
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-xs text-slate-300 rounded border border-slate-700 transition"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </a>
      </div>

      {/* Side-by-Side preview layout */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* PDF Frame */}
        <div className="flex-1 bg-slate-950 border-r border-slate-800 relative">
          <iframe
            src={`${fileUrl}#toolbar=0`}
            className="w-full h-full border-0"
            title="Document Preview"
          />
        </div>

        {/* OCR Panel */}
        <div className="w-80 flex flex-col bg-slate-900/40">
          <div className="p-4 border-b border-slate-850 bg-slate-900/80 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              OCR Extracted Data
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
                ocrStatus === 'completed'
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}
            >
              {ocrStatus}
            </span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {ocrData.length === 0 ? (
              <p className="text-xs text-slate-500 italic text-center py-8">
                No OCR extractions available for this document type.
              </p>
            ) : (
              ocrData.map((field) => (
                <div key={field.id} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">{field.field_name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Conf: {field.confidence_score}%
                    </span>
                  </div>
                  <input
                    type="text"
                    disabled={!isReviewer}
                    value={field.field_value}
                    onChange={(e) => onValueChange && onValueChange(field.id, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-350 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
                  />
                </div>
              ))
            )}
          </div>

          {/* Validation Review Panel Actions */}
          <div className="p-4 border-t border-slate-850 bg-slate-900/60 space-y-3">
            <div className="flex items-center gap-2 text-[10px] text-slate-500 bg-slate-950/40 p-2.5 rounded border border-slate-850">
              <ShieldAlert className="h-4 w-4 text-amber-400 flex-shrink-0" />
              <span>
                {isReviewer
                  ? 'As a Document Reviewer, you can edit fields to correct transcriptions and approve.'
                  : 'Fields are read-only. Role Document Reviewer is required to correct OCR.'}
              </span>
            </div>

            {isReviewer && reviewStatus !== 'approved' && (
              <button
                onClick={onApprove}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold transition"
              >
                <CheckCircle className="h-4 w-4" />
                Approve & Save OCR
              </button>
            )}

            {reviewStatus === 'approved' && (
              <div className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded text-xs font-semibold">
                <CheckCircle className="h-4 w-4" />
                Approved & Verified
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
