'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Download, ShieldAlert, CheckCircle, Eye, Layout, RefreshCw, Loader2, X } from 'lucide-react';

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
  const [viewMode, setViewMode] = useState<'raw' | 'telemetry'>('telemetry');
  const [focusedFieldId, setFocusedFieldId] = useState<string | null>(null);
  const [showRecreateModal, setShowRecreateModal] = useState(false);
  const [isRecreating, setIsRecreating] = useState(false);

  const recreatePdf = async () => {
    try {
      setIsRecreating(true);
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([600, 400]);
      
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      // Draw border
      page.drawRectangle({
        x: 20,
        y: 20,
        width: 560,
        height: 360,
        borderColor: rgb(0.1, 0.1, 0.1),
        borderWidth: 1.5,
      });

      // Draw background pattern (grid)
      for (let i = 40; i < 580; i += 40) {
        page.drawLine({
          start: { x: i, y: 20 },
          end: { x: i, y: 380 },
          color: rgb(0.95, 0.95, 0.95),
          thickness: 0.5,
        });
      }
      for (let j = 40; j < 380; j += 40) {
        page.drawLine({
          start: { x: 20, y: j },
          end: { x: 580, y: j },
          color: rgb(0.95, 0.95, 0.95),
          thickness: 0.5,
        });
      }

      // Draw tricolor signature
      page.drawRectangle({ x: 20, y: 374, width: 186, height: 6, color: rgb(0.117, 0.564, 1.0) });
      page.drawRectangle({ x: 206, y: 374, width: 186, height: 6, color: rgb(0.0, 0.125, 0.376) });
      page.drawRectangle({ x: 392, y: 374, width: 188, height: 6, color: rgb(0.88, 0.078, 0.176) });

      // Draw Header Text
      page.drawText('VERIFIABLE DOCUMENT RE-CREATION PROTOCOL', {
        x: 40,
        y: 350,
        size: 13,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });

      page.drawText(`DOCUMENT TYPE: ${documentType.toUpperCase()} (UPDATED RECORD)`, {
        x: 40,
        y: 334,
        size: 8,
        font: fontBold,
        color: rgb(0.4, 0.4, 0.4),
      });

      // Horizontal separator line
      page.drawLine({
        start: { x: 40, y: 320 },
        end: { x: 560, y: 320 },
        color: rgb(0.8, 0.8, 0.8),
        thickness: 1,
      });

      // Fields renderer based on doc type
      let yOffset = 280;
      const drawField = (label: string, val: string) => {
        page.drawText(label.toUpperCase(), {
          x: 60,
          y: yOffset,
          size: 8,
          font: fontBold,
          color: rgb(0.5, 0.5, 0.5),
        });
        page.drawText(val || 'N/A', {
          x: 220,
          y: yOffset,
          size: 11,
          font: fontRegular,
          color: rgb(0.1, 0.1, 0.1),
        });
        yOffset -= 35;
      };

      if (isPassport) {
        drawField('Passport Number', passportNumField?.field_value || 'UNKNOWN');
        drawField('Full Name', passportNameField?.field_value || 'UNKNOWN');
        drawField('Date of Birth', passportDobField?.field_value || 'UNKNOWN');
        drawField('Date of Expiry', passportExpiryField?.field_value || 'UNKNOWN');
      } else if (isBankStatement) {
        drawField('Account Holder', bankHolderField?.field_value || 'UNKNOWN');
        drawField('Account Number', bankNumField?.field_value || 'UNKNOWN');
        drawField('Average Balance', `INR ${bankAvgField?.field_value || '0'}`);
        drawField('Closing Balance', `INR ${bankClsField?.field_value || '0'}`);
      } else if (isSalarySlip) {
        drawField('Employer Name', salaryEmployerField?.field_value || 'UNKNOWN');
        drawField('Salary Paid', `INR ${salaryPayField?.field_value || '0'}`);
        drawField('Payment Month', salaryMonthField?.field_value || 'UNKNOWN');
      } else {
        ocrData.forEach(field => {
          drawField(field.field_name, field.field_value);
        });
      }

      // Draw footer / stamp block
      page.drawRectangle({
        x: 420,
        y: 60,
        width: 120,
        height: 120,
        borderColor: rgb(0.117, 0.564, 1.0),
        borderWidth: 1,
      });
      page.drawText('VERIFIED COPY', {
        x: 440,
        y: 150,
        size: 9,
        font: fontBold,
        color: rgb(0.117, 0.564, 1.0),
      });
      page.drawText('AUTO-RECREATED', {
        x: 435,
        y: 130,
        size: 8,
        font: fontRegular,
        color: rgb(0.117, 0.564, 1.0),
      });
      page.drawText(new Date().toLocaleDateString(), {
        x: 450,
        y: 110,
        size: 8,
        font: fontRegular,
        color: rgb(0.117, 0.564, 1.0),
      });

      // Save PDF document
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes.buffer as any], { type: 'application/pdf' });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${documentType.toLowerCase().replace(/\s+/g, '_')}_recreated.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);

      setIsRecreating(false);
      setShowRecreateModal(false);
    } catch (err) {
      console.error('Failed to recreate PDF:', err);
      setIsRecreating(false);
      alert('Error recreating PDF document.');
    }
  };

  // Auto-switch to telemetry view when document changes to present the premium interactive interface
  useEffect(() => {
    setViewMode('telemetry');
  }, [fileUrl, documentType]);

  if (!fileUrl) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-surface-soft border border-dashed border-hairline p-8 text-center text-muted select-none" style={{ borderRadius: '0px' }}>
        <FileText className="h-12 w-12 text-muted/30 mb-3" />
        <h3 className="text-white font-display text-sm font-bold uppercase tracking-wider mb-1">No Document Selected</h3>
        <p className="text-xs text-muted max-w-xs font-light">
          Select an uploaded checklist item to preview the file and review its OCR extractions.
        </p>
      </div>
    );
  }

  const isReviewer = role === 'document_reviewer' || role === 'admin';

  // Find extraction fields helper with synonym mapping to handle dynamic field names
  const getFieldVal = (name: string) => {
    const term = name.toLowerCase();
    return ocrData.find(f => {
      const fieldName = f.field_name.toLowerCase();
      if (fieldName === term) return true;
      if (term === 'name' && (fieldName.includes('name') || fieldName.includes('holder') || fieldName.includes('issued to'))) return true;
      if (term === 'passport number' && (fieldName.includes('passport') || fieldName.includes('document id'))) return true;
      if (term === 'account holder' && (fieldName.includes('holder') || fieldName.includes('issued to') || fieldName.includes('name'))) return true;
      if (term === 'salary' && (fieldName.includes('salary') || fieldName.includes('pay') || fieldName.includes('amount'))) return true;
      return false;
    });
  };

  const passportNumField = getFieldVal('Passport Number');
  const passportNameField = getFieldVal('Name');
  const passportDobField = getFieldVal('DOB');
  const passportExpiryField = getFieldVal('Expiry Date');

  const bankHolderField = getFieldVal('Account Holder');
  const bankNumField = getFieldVal('Account Number');
  const bankAvgField = getFieldVal('Average Balance');
  const bankClsField = getFieldVal('Closing Balance');

  const salaryEmployerField = getFieldVal('Employer');
  const salaryPayField = getFieldVal('Salary');
  const salaryMonthField = getFieldVal('Month');

  const normalizedDocType = documentType.toLowerCase();
  const isPassport = normalizedDocType.includes('passport') || normalizedDocType.includes('bio-data');
  const isBankStatement = normalizedDocType.includes('bank') || normalizedDocType.includes('statement');
  const isSalarySlip = normalizedDocType.includes('salary') || normalizedDocType.includes('slip') || normalizedDocType.includes('income');

  // Trigger focus on right sidebar input
  const handleOverlayClick = (fieldId: string) => {
    setFocusedFieldId(fieldId);
    const inputElement = document.getElementById(`ocr-input-${fieldId}`);
    if (inputElement) {
      inputElement.focus();
    }
  };

  const isImage = fileUrl.toLowerCase().includes('.png') ||
                  fileUrl.toLowerCase().includes('.jpg') ||
                  fileUrl.toLowerCase().includes('.jpeg') ||
                  fileUrl.toLowerCase().includes('.webp') ||
                  normalizedDocType.includes('photograph') ||
                  normalizedDocType.includes('photo') ||
                  normalizedDocType.includes('image');

  return (
    <div className="h-full flex flex-col bg-surface-card border border-hairline overflow-hidden select-none" style={{ borderRadius: '0px' }}>
      {/* Viewer Header */}
      <div className="px-6 py-4 border-b border-hairline bg-surface-soft flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h3 className="font-display font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-m-blue-dark"></span>
              {documentType} Analysis
            </h3>
            <p className="text-[10px] text-muted font-mono mt-0.5 truncate max-w-sm">
              PATH: {fileUrl}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Download Original link */}
          <a
            href={fileUrl}
            download={`${documentType.toLowerCase().replace(/\s+/g, '_')}_original.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 border border-hairline text-muted hover:text-white hover:border-white text-[9px] font-bold uppercase tracking-wider transition-colors duration-150 cursor-pointer"
            style={{ borderRadius: '0px' }}
          >
            <Download className="h-3 w-3" />
            Download Original
          </a>

          {/* Re-create PDF Button */}
          <button
            onClick={() => setShowRecreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-black hover:bg-white/90 text-[9px] font-bold uppercase tracking-wider transition-colors duration-150 cursor-pointer"
            style={{ borderRadius: '0px' }}
          >
            <RefreshCw className="h-3 w-3" />
            Re-create PDF
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 bg-canvas border border-hairline p-0.5">
            <button
              onClick={() => setViewMode('telemetry')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider transition-colors duration-150 ${
                viewMode === 'telemetry' ? 'bg-white text-black' : 'text-muted hover:text-white'
              }`}
              style={{ borderRadius: '0px' }}
            >
              <Layout className="h-3 w-3" />
              Telemetry Map
            </button>
            <button
              onClick={() => setViewMode('raw')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider transition-colors duration-150 ${
                viewMode === 'raw' ? 'bg-white text-black' : 'text-muted hover:text-white'
              }`}
              style={{ borderRadius: '0px' }}
            >
              <Eye className="h-3 w-3" />
              Raw PDF
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side preview layout */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        
        {/* Document Display Area */}
        <div className="flex-1 bg-canvas border-r border-hairline relative overflow-auto p-8 flex items-center justify-center">
          {viewMode === 'raw' ? (
            isImage ? (
              <img
                src={fileUrl}
                alt={documentType}
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <iframe
                src={`${fileUrl}#toolbar=0`}
                className="w-full h-full border-0"
                title="Document Preview"
              />
            )
          ) : (
            /* TELEMETRY MAP: Interactive Mock Document Canvas */
            <div className="relative w-[480px] h-[320px] bg-surface-soft border border-hairline shadow-2xl p-6 text-white overflow-hidden flex-shrink-0">
              {/* Telemetry Grid Background */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f1f1f_1px,transparent_1px),linear-gradient(to_bottom,#1f1f1f_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
              
              {/* Brand watermark */}
              <div className="absolute top-2 right-4 flex h-3 w-6 flex-col opacity-40">
                <div className="flex-1 bg-m-blue-light"></div>
                <div className="flex-1 bg-m-blue-dark"></div>
                <div className="flex-1 bg-m-red"></div>
              </div>

              {/* Passport Template */}
              {isPassport && (
                <div className="h-full flex flex-col justify-between relative z-10">
                  <div className="border-b border-hairline pb-2 mb-4 flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-m-blue-light font-display">REPUBLIC OF INDIA PASSPORT</span>
                    <span className="text-[8px] font-mono text-muted">TYPE: P</span>
                  </div>

                  <div className="flex-1 flex gap-6">
                    {/* Passport Photo Wireframe */}
                    <div className="w-1/3 border border-dashed border-hairline bg-surface-card flex flex-col items-center justify-center p-2 relative">
                      <div className="h-14 w-10 border border-hairline rounded-none bg-canvas flex items-center justify-center text-muted text-[10px]">PHOTO</div>
                      <span className="text-[8px] text-muted mt-2 font-mono uppercase">HOLDER SEAL</span>
                    </div>

                    {/* Passport Fields List */}
                    <div className="flex-1 space-y-4">
                      {/* Name */}
                      <div className="relative">
                        <span className="text-[8px] text-muted uppercase block">Surname / Given Name</span>
                        <span className="text-xs font-bold font-mono tracking-wide uppercase">{passportNameField?.field_value || 'UNKNOWN'}</span>
                        
                        {passportNameField && (
                          <div
                            onClick={() => handleOverlayClick(passportNameField.id)}
                            className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === passportNameField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>

                      {/* Passport Number */}
                      <div className="relative">
                        <span className="text-[8px] text-muted uppercase block">Passport Number</span>
                        <span className="text-xs font-bold font-mono text-white tracking-widest uppercase">{passportNumField?.field_value || 'UNKNOWN'}</span>
                        
                        {passportNumField && (
                          <div
                            onClick={() => handleOverlayClick(passportNumField.id)}
                            className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === passportNumField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>

                      {/* DOB & Expiry row */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="relative">
                          <span className="text-[8px] text-muted uppercase block">Date of Birth</span>
                          <span className="text-xs font-bold font-mono tracking-wide">{passportDobField?.field_value || 'UNKNOWN'}</span>
                          
                          {passportDobField && (
                            <div
                              onClick={() => handleOverlayClick(passportDobField.id)}
                              className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                                focusedFieldId === passportDobField.id
                                  ? 'border-m-red bg-m-red/5'
                                  : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                              }`}
                            ></div>
                          )}
                        </div>

                        <div className="relative">
                          <span className="text-[8px] text-muted uppercase block">Date of Expiry</span>
                          <span className="text-xs font-bold font-mono tracking-wide">{passportExpiryField?.field_value || 'UNKNOWN'}</span>
                          
                          {passportExpiryField && (
                            <div
                              onClick={() => handleOverlayClick(passportExpiryField.id)}
                              className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                                focusedFieldId === passportExpiryField.id
                                  ? 'border-m-red bg-m-red/5'
                                  : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                              }`}
                            ></div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bank Statement Template */}
              {isBankStatement && (
                <div className="h-full flex flex-col justify-between relative z-10">
                  <div className="border-b border-hairline pb-2 mb-4 flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-m-blue-light font-display">HDFC GLOBAL BANKING</span>
                    <span className="text-[8px] font-mono text-muted">TRANSACTION REPORT</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    {/* Account Holder */}
                    <div className="relative">
                      <span className="text-[8px] text-muted uppercase block">Account Holder</span>
                      <span className="text-xs font-bold font-mono uppercase tracking-wide truncate block">{bankHolderField?.field_value || 'UNKNOWN'}</span>
                      
                      {bankHolderField && (
                        <div
                          onClick={() => handleOverlayClick(bankHolderField.id)}
                          className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                            focusedFieldId === bankHolderField.id
                              ? 'border-m-red bg-m-red/5'
                              : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                          }`}
                        ></div>
                      )}
                    </div>

                    {/* Account Number */}
                    <div className="relative">
                      <span className="text-[8px] text-muted uppercase block">Account Number</span>
                      <span className="text-xs font-bold font-mono tracking-widest uppercase">{bankNumField?.field_value || 'UNKNOWN'}</span>
                      
                      {bankNumField && (
                        <div
                          onClick={() => handleOverlayClick(bankNumField.id)}
                          className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                            focusedFieldId === bankNumField.id
                              ? 'border-m-red bg-m-red/5'
                              : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                          }`}
                        ></div>
                      )}
                    </div>
                  </div>

                  {/* Transaction Sheet Details Layout */}
                  <div className="border border-hairline bg-canvas p-3 flex-1 flex flex-col justify-between">
                    <div className="text-[8px] text-muted uppercase tracking-widest pb-1 border-b border-hairline flex justify-between">
                      <span>Recent Activity</span>
                      <span>LEDGER STATEMENT</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      {/* Average Balance */}
                      <div className="relative bg-surface-soft p-2 border border-hairline">
                        <span className="text-[7px] text-muted uppercase block font-bold">Average Monthly Balance</span>
                        <span className="text-sm font-bold font-mono text-white tracking-tight">₹ {parseFloat(bankAvgField?.field_value || '0').toLocaleString()}</span>
                        
                        {bankAvgField && (
                          <div
                            onClick={() => handleOverlayClick(bankAvgField.id)}
                            className={`absolute -inset-1 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === bankAvgField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>

                      {/* Closing Balance */}
                      <div className="relative bg-surface-soft p-2 border border-hairline">
                        <span className="text-[7px] text-muted uppercase block font-bold">Closing Account Balance</span>
                        <span className="text-sm font-bold font-mono text-m-blue-light tracking-tight">₹ {parseFloat(bankClsField?.field_value || '0').toLocaleString()}</span>
                        
                        {bankClsField && (
                          <div
                            onClick={() => handleOverlayClick(bankClsField.id)}
                            className={`absolute -inset-1 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === bankClsField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Salary Slip Template */}
              {isSalarySlip && (
                <div className="h-full flex flex-col justify-between relative z-10">
                  <div className="border-b border-hairline pb-2 mb-4 flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-m-blue-light font-display">PAYROLL SLIP & REMUNERATION</span>
                    <span className="text-[8px] font-mono text-muted">CONFIDENTIAL</span>
                  </div>

                  <div className="flex-1 grid grid-cols-2 gap-4">
                    <div className="space-y-4">
                      {/* Employer */}
                      <div className="relative">
                        <span className="text-[8px] text-muted uppercase block">Employer Name</span>
                        <span className="text-xs font-bold font-mono uppercase block truncate">{salaryEmployerField?.field_value || 'UNKNOWN'}</span>
                        
                        {salaryEmployerField && (
                          <div
                            onClick={() => handleOverlayClick(salaryEmployerField.id)}
                            className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === salaryEmployerField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>

                      {/* Month */}
                      <div className="relative">
                        <span className="text-[8px] text-muted uppercase block">Payment Month / Period</span>
                        <span className="text-xs font-bold font-mono uppercase">{salaryMonthField?.field_value || 'UNKNOWN'}</span>
                        
                        {salaryMonthField && (
                          <div
                            onClick={() => handleOverlayClick(salaryMonthField.id)}
                            className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                              focusedFieldId === salaryMonthField.id
                                ? 'border-m-red bg-m-red/5'
                                : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                            }`}
                          ></div>
                        )}
                      </div>
                    </div>

                    {/* Salary pay panel */}
                    <div className="border border-hairline bg-canvas p-4 flex flex-col justify-center relative">
                      <span className="text-[8px] text-muted uppercase tracking-wider block mb-1">Gross Remuneration Paid</span>
                      <span className="text-lg font-bold font-mono text-emerald-400 tracking-tight">₹ {parseFloat(salaryPayField?.field_value || '0').toLocaleString()}</span>
                      <div className="h-1 bg-emerald-500 w-full mt-3"></div>
                      
                      {salaryPayField && (
                        <div
                          onClick={() => handleOverlayClick(salaryPayField.id)}
                          className={`absolute -inset-2 border cursor-pointer transition-all duration-100 ${
                            focusedFieldId === salaryPayField.id
                              ? 'border-m-red bg-m-red/5'
                              : 'border-dashed border-m-blue-dark/20 hover:border-white/50 bg-m-blue-dark/5'
                          }`}
                        ></div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* General Telemetry Fallback Template */}
              {!isPassport && !isBankStatement && !isSalarySlip && (
                <div className="h-full flex flex-col justify-between relative z-10">
                  <div className="border-b border-hairline pb-2 mb-4 flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-m-blue-light font-display">VERIFIABLE SUPPORTING RECORD</span>
                    <span className="text-[8px] font-mono text-muted">DOCUMENT</span>
                  </div>

                  <div className="flex-1 flex flex-col justify-center items-center border border-dashed border-hairline p-6 bg-canvas">
                    <FileText className="h-12 w-12 text-muted/30 mb-2" />
                    <span className="text-xs text-white font-bold uppercase font-display">{documentType} file detected</span>
                    <span className="text-[9px] text-muted font-mono uppercase mt-1">NO VISUAL TELEMETRY MAP FOR THIS RECORD</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* OCR Panel */}
        <div className="w-80 flex flex-col bg-canvas">
          <div className="p-4 border-b border-hairline bg-surface-soft flex items-center justify-between">
            <span className="label-machined text-[10px] text-muted tracking-wider">
              OCR EXTRACTED DATA
            </span>
            <span
              className={`inline-flex px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${
                ocrStatus === 'completed'
                  ? 'bg-m-blue-dark/5 text-m-blue-dark border-m-blue-dark/20'
                  : 'bg-amber-500/5 text-amber-400 border-amber-500/20'
              }`}
            >
              {ocrStatus}
            </span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {ocrData.length === 0 ? (
              <p className="text-xs text-muted italic text-center py-8">
                No OCR extractions available for this document type.
              </p>
            ) : (
              ocrData.map((field) => (
                <div key={field.id} className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                    <span className="text-muted">{field.field_name}</span>
                    <span className="text-[10px] text-white font-mono">
                      CONF: {field.confidence_score}%
                    </span>
                  </div>
                  <input
                    type="text"
                    id={`ocr-input-${field.id}`}
                    disabled={!isReviewer}
                    value={field.field_value}
                    onFocus={() => setFocusedFieldId(field.id)}
                    onBlur={() => setFocusedFieldId(null)}
                    onChange={(e) => onValueChange && onValueChange(field.id, e.target.value)}
                    className={`w-full bg-surface-card border px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-white focus-ring-bmw disabled:opacity-60 uppercase transition-colors duration-100 ${
                      focusedFieldId === field.id ? 'border-m-red' : 'border-hairline'
                    }`}
                    style={{ borderRadius: '0px' }}
                  />
                </div>
              ))
            )}
          </div>

          {/* Validation Review Panel Actions */}
          <div className="p-4 border-t border-hairline bg-surface-soft space-y-3">
            <div className="flex items-start gap-2 text-[10px] text-muted bg-canvas p-2.5 border border-hairline" style={{ borderRadius: '0px' }}>
              <ShieldAlert className="h-4 w-4 text-m-red flex-shrink-0" />
              <span className="font-light uppercase tracking-wide leading-normal">
                {isReviewer
                  ? 'Persona Reviewer: Edit parsed fields to correct OCR, then commit approval.'
                  : 'READ-ONLY. Persona Reviewer permission is required to override OCR.'}
              </span>
            </div>

            {isReviewer && reviewStatus !== 'approved' && (
              <button
                onClick={onApprove}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-white/90 text-black text-xs font-bold uppercase tracking-widest transition-colors duration-150 focus-ring-bmw"
                style={{ borderRadius: '0px' }}
              >
                <CheckCircle className="h-4 w-4" />
                APPROVE & VERIFY
              </button>
            )}

            {reviewStatus === 'approved' && (
              <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-widest" style={{ borderRadius: '0px' }}>
                <CheckCircle className="h-4 w-4" />
                APPROVED & CHECKED
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Re-create Document Confirmation Modal */}
      {showRecreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-[450px] bg-surface-card border border-white text-white p-6 space-y-6 relative" style={{ borderRadius: '0px' }}>
            <div className="absolute top-2 right-4 flex h-3 w-6 flex-col">
              <div className="flex-1 bg-m-blue-light"></div>
              <div className="flex-1 bg-m-blue-dark"></div>
              <div className="flex-1 bg-m-red"></div>
            </div>

            <div>
              <h3 className="text-sm font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-m-blue-light" />
                Re-create Document
              </h3>
              <p className="text-[10px] text-muted uppercase mt-1">
                Generate copy with corrected OCR data
              </p>
            </div>

            <div className="m-stripe w-full"></div>

            <div className="text-xs text-muted font-light leading-relaxed space-y-3">
              <p>
                Would you like to re-create the <strong className="text-white">{documentType}</strong> file using the current corrected OCR values?
              </p>
              <p>
                This will compile a brand new, clean PDF document containing your corrected fields and download it to your local device.
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-hairline pt-4">
              <button
                onClick={() => setShowRecreateModal(false)}
                className="px-4 py-2 border border-hairline text-[10px] font-bold uppercase tracking-widest text-muted hover:text-white bg-transparent transition-colors duration-150 cursor-pointer"
                style={{ borderRadius: '0px' }}
              >
                Cancel
              </button>
              <button
                disabled={isRecreating}
                onClick={recreatePdf}
                className="px-4 py-2 border border-white text-[10px] font-bold uppercase tracking-widest text-white bg-transparent hover:bg-white hover:text-black transition-colors duration-150 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                style={{ borderRadius: '0px' }}
              >
                {isRecreating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-create & Download
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
