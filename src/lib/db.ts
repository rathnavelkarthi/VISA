import 'server-only';
import { getSupabaseAdmin } from './supabase-server';
import {
  visaGroupTemplates,
  getDocumentsForCountryPure,
  getChecklistDetailsPure,
  type VisaGroupTemplate,
  type ChecklistDetail
} from './visa-templates';

// ─── Domain interfaces (byte-identical with prior version) ─────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'visa_officer' | 'document_reviewer';
  created_at: string;
}

export interface Applicant {
  id: string;
  name: string;
  passport_number: string;
  dob: string;
  nationality: string;
  phone: string;
  email: string;
  address: string;
  lead_status: 'New Lead' | 'Contacted' | 'Interested' | 'Documents Pending' | 'Processing' | 'Approved' | 'Rejected';
  age?: number;
  marital_status?: 'Single' | 'Married' | 'Divorced' | 'Widowed';
  occupation?: 'Salaried' | 'Self-Employed' | 'Student' | 'Unemployed' | 'Retired';
  monthly_income?: number;
  travel_history_count?: 'None' | '1-2 Countries' | '3+ Countries';
  created_at: string;
}

export interface TravelRecord {
  id: string;
  applicant_id: string;
  country: string;
  entry_date: string;
  exit_date: string;
  visa_type: string;
  status: 'Active' | 'Completed' | 'Rejected' | 'Overstay';
  rejection_reason?: string;
  notes?: string;
}

export interface RefusalAnalysis {
  id: string;
  case_id: string;
  applicant_id: string;
  file_url: string;
  raw_text: string;
  parsed_grounds: string[];
  corrective_steps: string[];
  severity: 'low' | 'medium' | 'high';
  analyzed_at: string;
}

export interface CoverLetter {
  id: string;
  case_id: string;
  type: 'tourist' | 'business' | 'invitation';
  body_md: string;
  generated_at: string;
}

export interface InterviewPrep {
  id: string;
  case_id: string;
  country: string;
  visa_type: string;
  questions: { q: string; suggested_answer: string }[];
  generated_at: string;
}

export interface Agent {
  id: string;
  name: string;
  city: string;
  commission_rate: number;
  contact: string;
  created_at: string;
}

export interface Referral {
  id: string;
  agent_id: string;
  applicant_id: string;
  case_id: string;
  commission_amount: number;
  paid: boolean;
  referred_at: string;
}

export interface Appointment {
  id: string;
  case_id: string;
  type: 'vfs' | 'biometrics' | 'interview';
  scheduled_at: string;
  location: string;
  status: 'scheduled' | 'attended' | 'missed';
  notes?: string;
}

export interface WhatsappMessage {
  id: string;
  case_id: string;
  applicant_phone: string;
  template_id: string;
  body: string;
  sent_at: string;
  simulated: true;
}

export interface VisaCase {
  id: string;
  applicant_id: string;
  country: string;
  visa_type: string;
  status: 'Documentation Pending' | 'Under Review' | 'Ready for Submission' | 'Submitted' | 'Approved' | 'Rejected' | 'Closed';
  assigned_user: string | null;
  travel_date: string;
  created_at: string;
  fee_amount?: number;
  revenue_recognized?: boolean;
}

export interface ChecklistItem {
  id: string;
  case_id: string;
  document_name: string;
  status: 'Missing' | 'Uploaded' | 'Under Review' | 'Approved' | 'Rejected';
  verified_by?: string | null;
  verified_at?: string | null;
  country: string;
  visa_type: string;
  mandatory: 'Yes' | 'No';
  conditional_requirement: string;
  template_available: 'Yes' | 'No';
  document_format: string;
  verification_required: 'Yes' | 'No';
  validity_period: string;
  embassy_notes: string;
}

export interface DocumentRecord {
  id: string;
  case_id: string;
  document_type: string;
  file_url: string;
  ocr_status: 'pending' | 'processing' | 'completed' | 'failed';
  review_status: 'pending' | 'under_review' | 'approved' | 'rejected';
  uploaded_at: string;
  updated_at: string;
}

export interface OCRExtraction {
  id: string;
  document_id: string;
  field_name: string;
  field_value: string;
  confidence_score: number;
}

export interface OCRCorrection {
  id: string;
  extraction_id: string;
  original_value: string;
  corrected_value: string;
  corrected_by: string;
  corrected_at: string;
}

export interface CaseNote {
  id: string;
  case_id: string;
  note: string;
  created_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  case_id: string;
  event_type: string;
  description: string;
  performed_by: string;
  created_at: string;
}

// Re-exports so existing imports keep working
export { visaGroupTemplates };
export type { VisaGroupTemplate, ChecklistDetail };

// ─── VCMSDB ───────────────────────────────────────────────────────────────────

function db() {
  return getSupabaseAdmin();
}

function must<T>(data: T | null, err: { message: string } | null, what: string): T {
  if (err) throw new Error(`${what}: ${err.message}`);
  if (data === null) throw new Error(`${what}: not found`);
  return data;
}

export class VCMSDB {
  // ─── Users ──────────────────────────────────────────────────────────────────
  static async getUsers(): Promise<User[]> {
    const { data, error } = await db().from('users').select('*').order('created_at', { ascending: true });
    if (error) throw new Error(`getUsers: ${error.message}`);
    return (data as User[]) || [];
  }

  // ─── Applicants ─────────────────────────────────────────────────────────────
  static async getApplicants(): Promise<Applicant[]> {
    const { data, error } = await db().from('applicants').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(`getApplicants: ${error.message}`);
    return (data as Applicant[]) || [];
  }

  static async addApplicant(
    applicant: Omit<Applicant, 'id' | 'created_at' | 'lead_status'> & { lead_status?: Applicant['lead_status'] }
  ): Promise<Applicant> {
    const insert = {
      name: applicant.name,
      passport_number: applicant.passport_number,
      dob: applicant.dob,
      nationality: applicant.nationality,
      phone: applicant.phone,
      email: applicant.email,
      address: applicant.address,
      lead_status: applicant.lead_status || 'New Lead',
      age: applicant.age,
      marital_status: applicant.marital_status,
      occupation: applicant.occupation,
      monthly_income: applicant.monthly_income,
      travel_history_count: applicant.travel_history_count
    };
    const { data, error } = await db().from('applicants').insert(insert).select().single();
    return must(data as Applicant | null, error, 'addApplicant');
  }

  static async updateApplicantLeadStatus(id: string, leadStatus: Applicant['lead_status']): Promise<Applicant> {
    const { data, error } = await db()
      .from('applicants')
      .update({ lead_status: leadStatus })
      .eq('id', id)
      .select()
      .single();
    const updated = must(data as Applicant | null, error, 'updateApplicantLeadStatus');

    // Sync mirrored cases.status
    let syncedStatus: VisaCase['status'] | null = null;
    if (leadStatus === 'Documents Pending') syncedStatus = 'Documentation Pending';
    else if (leadStatus === 'Processing') syncedStatus = 'Under Review';
    else if (leadStatus === 'Approved') syncedStatus = 'Approved';
    else if (leadStatus === 'Rejected') syncedStatus = 'Rejected';

    if (syncedStatus) {
      await db().from('visa_cases').update({ status: syncedStatus }).eq('applicant_id', id).neq('status', syncedStatus);
    }
    return updated;
  }

  static async updateApplicantEligibility(id: string, data: {
    age?: number;
    marital_status?: Applicant['marital_status'];
    occupation?: Applicant['occupation'];
    monthly_income?: number;
    travel_history_count?: Applicant['travel_history_count'];
  }): Promise<Applicant> {
    const { data: row, error } = await db().from('applicants').update(data).eq('id', id).select().single();
    return must(row as Applicant | null, error, 'updateApplicantEligibility');
  }

  // ─── Cases ──────────────────────────────────────────────────────────────────
  static async getCases(): Promise<VisaCase[]> {
    const { data, error } = await db().from('visa_cases').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(`getCases: ${error.message}`);
    return (data as VisaCase[]) || [];
  }

  static async getCaseById(id: string): Promise<VisaCase | undefined> {
    const { data, error } = await db().from('visa_cases').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`getCaseById: ${error.message}`);
    return (data as VisaCase | null) || undefined;
  }

  static getDocumentsForCountry(country: string) {
    return getDocumentsForCountryPure(country);
  }

  static getChecklistDetails(country: string, visaType: string): ChecklistDetail[] {
    return getChecklistDetailsPure(country, visaType);
  }

  static async addCase(visaCase: Omit<VisaCase, 'id' | 'created_at' | 'status'>): Promise<VisaCase> {
    const insert = {
      applicant_id: visaCase.applicant_id,
      country: visaCase.country,
      visa_type: visaCase.visa_type,
      status: 'Documentation Pending' as const,
      assigned_user: visaCase.assigned_user,
      travel_date: visaCase.travel_date,
      fee_amount: visaCase.fee_amount,
      revenue_recognized: visaCase.revenue_recognized
    };
    const { data, error } = await db().from('visa_cases').insert(insert).select().single();
    const newCase = must(data as VisaCase | null, error, 'addCase');

    // Auto-generate checklist items
    const checklistDetails = getChecklistDetailsPure(visaCase.country, visaCase.visa_type);
    if (checklistDetails.length) {
      const rows = checklistDetails.map(detail => ({
        case_id: newCase.id,
        document_name: detail.document_name,
        status: 'Missing' as const,
        country: visaCase.country,
        visa_type: visaCase.visa_type,
        mandatory: detail.mandatory,
        conditional_requirement: detail.conditional_requirement,
        template_available: detail.template_available,
        document_format: detail.document_format,
        verification_required: detail.verification_required,
        validity_period: detail.validity_period,
        embassy_notes: detail.embassy_notes
      }));
      const { error: clErr } = await db().from('checklist_items').insert(rows);
      if (clErr) throw new Error(`addCase.checklist_items: ${clErr.message}`);
    }

    return newCase;
  }

  static async updateCaseStatus(id: string, status: VisaCase['status']): Promise<VisaCase> {
    const { data, error } = await db().from('visa_cases').update({ status }).eq('id', id).select().single();
    return must(data as VisaCase | null, error, 'updateCaseStatus');
  }

  static async updateCaseRevenue(id: string, fee_amount: number, revenue_recognized: boolean): Promise<VisaCase> {
    const { data, error } = await db()
      .from('visa_cases')
      .update({ fee_amount, revenue_recognized })
      .eq('id', id)
      .select()
      .single();
    return must(data as VisaCase | null, error, 'updateCaseRevenue');
  }

  // ─── Checklist Items ────────────────────────────────────────────────────────
  static async getChecklistItems(caseId?: string): Promise<ChecklistItem[]> {
    let q = db().from('checklist_items').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q;
    if (error) throw new Error(`getChecklistItems: ${error.message}`);
    return (data as ChecklistItem[]) || [];
  }

  static async updateChecklistStatus(id: string, status: ChecklistItem['status'], userId?: string): Promise<ChecklistItem> {
    const patch: Record<string, unknown> = { status };
    if (status === 'Approved' || status === 'Rejected') {
      patch.verified_by = userId || 'u1';
      patch.verified_at = new Date().toISOString();
    }
    const { data, error } = await db().from('checklist_items').update(patch).eq('id', id).select().single();
    return must(data as ChecklistItem | null, error, 'updateChecklistStatus');
  }

  // ─── Documents ──────────────────────────────────────────────────────────────
  static async getDocuments(caseId?: string): Promise<DocumentRecord[]> {
    let q = db().from('documents').select('id, case_id, document_type, file_url, ocr_status, review_status, uploaded_at, updated_at');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('uploaded_at', { ascending: false });
    if (error) throw new Error(`getDocuments: ${error.message}`);
    return (data as DocumentRecord[]) || [];
  }

  static async getDocumentById(id: string): Promise<DocumentRecord | undefined> {
    const { data, error } = await db()
      .from('documents')
      .select('id, case_id, document_type, file_url, ocr_status, review_status, uploaded_at, updated_at')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(`getDocumentById: ${error.message}`);
    return (data as DocumentRecord | null) || undefined;
  }

  static async addDocument(caseId: string, type: string, fileUrl: string): Promise<DocumentRecord> {
    const { data, error } = await db()
      .from('documents')
      .insert({
        case_id: caseId,
        document_type: type,
        file_url: fileUrl,
        ocr_status: 'pending' as const,
        review_status: 'pending' as const
      })
      .select('id, case_id, document_type, file_url, ocr_status, review_status, uploaded_at, updated_at')
      .single();
    const newDoc = must(data as DocumentRecord | null, error, 'addDocument');

    // Mark matching checklist item as Uploaded
    const { data: cli } = await db()
      .from('checklist_items')
      .select('id')
      .eq('case_id', caseId)
      .eq('document_name', type)
      .maybeSingle();
    if (cli && (cli as { id: string }).id) {
      await db().from('checklist_items').update({ status: 'Uploaded' }).eq('id', (cli as { id: string }).id);
    }

    return newDoc;
  }

  static async updateDocumentReviewStatus(id: string, status: DocumentRecord['review_status']): Promise<DocumentRecord> {
    const { data, error } = await db()
      .from('documents')
      .update({ review_status: status })
      .eq('id', id)
      .select('id, case_id, document_type, file_url, ocr_status, review_status, uploaded_at, updated_at')
      .single();
    return must(data as DocumentRecord | null, error, 'updateDocumentReviewStatus');
  }

  static async updateDocumentOcrStatus(id: string, status: DocumentRecord['ocr_status']): Promise<DocumentRecord> {
    const { data, error } = await db()
      .from('documents')
      .update({ ocr_status: status })
      .eq('id', id)
      .select('id, case_id, document_type, file_url, ocr_status, review_status, uploaded_at, updated_at')
      .single();
    return must(data as DocumentRecord | null, error, 'updateDocumentOcrStatus');
  }

  // ─── OCR Extractions ────────────────────────────────────────────────────────
  static async getExtractions(docId?: string): Promise<OCRExtraction[]> {
    let q = db().from('ocr_extractions').select('*');
    if (docId) q = q.eq('document_id', docId);
    const { data, error } = await q;
    if (error) throw new Error(`getExtractions: ${error.message}`);
    return (data as OCRExtraction[]) || [];
  }

  static async addExtraction(extraction: Omit<OCRExtraction, 'id'>): Promise<OCRExtraction> {
    const { data, error } = await db().from('ocr_extractions').insert(extraction).select().single();
    return must(data as OCRExtraction | null, error, 'addExtraction');
  }

  static async updateExtractionValue(id: string, value: string): Promise<OCRExtraction> {
    const { data, error } = await db()
      .from('ocr_extractions')
      .update({ field_value: value })
      .eq('id', id)
      .select()
      .single();
    return must(data as OCRExtraction | null, error, 'updateExtractionValue');
  }

  // ─── OCR Corrections ────────────────────────────────────────────────────────
  static async getCorrections(): Promise<OCRCorrection[]> {
    const { data, error } = await db().from('ocr_corrections').select('*');
    if (error) throw new Error(`getCorrections: ${error.message}`);
    return (data as OCRCorrection[]) || [];
  }

  static async addCorrection(correction: Omit<OCRCorrection, 'id' | 'corrected_at'>): Promise<OCRCorrection> {
    const { data, error } = await db().from('ocr_corrections').insert(correction).select().single();
    return must(data as OCRCorrection | null, error, 'addCorrection');
  }

  // ─── Notes ──────────────────────────────────────────────────────────────────
  static async getNotes(caseId?: string): Promise<CaseNote[]> {
    let q = db().from('case_notes').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('created_at', { ascending: false });
    if (error) throw new Error(`getNotes: ${error.message}`);
    return (data as CaseNote[]) || [];
  }

  static async addNote(caseId: string, note: string, userId: string): Promise<CaseNote> {
    const { data, error } = await db()
      .from('case_notes')
      .insert({ case_id: caseId, note, created_by: userId })
      .select()
      .single();
    return must(data as CaseNote | null, error, 'addNote');
  }

  // ─── Audit Logs ─────────────────────────────────────────────────────────────
  static async getAuditLogs(caseId?: string): Promise<AuditLog[]> {
    let q = db().from('audit_logs').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('created_at', { ascending: false });
    if (error) throw new Error(`getAuditLogs: ${error.message}`);
    return (data as AuditLog[]) || [];
  }

  static async addAuditLog(caseId: string, eventType: string, description: string, performedBy: string): Promise<AuditLog> {
    const { data, error } = await db()
      .from('audit_logs')
      .insert({ case_id: caseId, event_type: eventType, description, performed_by: performedBy })
      .select()
      .single();
    return must(data as AuditLog | null, error, 'addAuditLog');
  }

  // ─── Travel Records ─────────────────────────────────────────────────────────
  static async getTravelRecords(applicantId?: string): Promise<TravelRecord[]> {
    let q = db().from('travel_records').select('*');
    if (applicantId) q = q.eq('applicant_id', applicantId);
    const { data, error } = await q;
    if (error) throw new Error(`getTravelRecords: ${error.message}`);
    return (data as TravelRecord[]) || [];
  }

  static async addTravelRecord(record: Omit<TravelRecord, 'id'>): Promise<TravelRecord> {
    const { data, error } = await db().from('travel_records').insert(record).select().single();
    return must(data as TravelRecord | null, error, 'addTravelRecord');
  }

  static async updateTravelRecord(id: string, patch: Partial<Omit<TravelRecord, 'id'>>): Promise<TravelRecord> {
    const { data, error } = await db().from('travel_records').update(patch).eq('id', id).select().single();
    return must(data as TravelRecord | null, error, 'updateTravelRecord');
  }

  static async deleteTravelRecord(id: string): Promise<void> {
    const { error } = await db().from('travel_records').delete().eq('id', id);
    if (error) throw new Error(`deleteTravelRecord: ${error.message}`);
  }

  // ─── Refusal Analyses ───────────────────────────────────────────────────────
  static async getRefusalAnalyses(caseId?: string): Promise<RefusalAnalysis[]> {
    let q = db().from('refusal_analyses').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('analyzed_at', { ascending: false });
    if (error) throw new Error(`getRefusalAnalyses: ${error.message}`);
    return (data as RefusalAnalysis[]) || [];
  }

  static async createRefusalAnalysis(analysis: Omit<RefusalAnalysis, 'id' | 'analyzed_at'>): Promise<RefusalAnalysis> {
    const { data, error } = await db().from('refusal_analyses').insert(analysis).select().single();
    return must(data as RefusalAnalysis | null, error, 'createRefusalAnalysis');
  }

  // ─── Cover Letters ──────────────────────────────────────────────────────────
  static async getCoverLetters(caseId?: string): Promise<CoverLetter[]> {
    let q = db().from('cover_letters').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('generated_at', { ascending: false });
    if (error) throw new Error(`getCoverLetters: ${error.message}`);
    return (data as CoverLetter[]) || [];
  }

  static async addCoverLetter(letter: Omit<CoverLetter, 'id' | 'generated_at'>): Promise<CoverLetter> {
    const { data, error } = await db().from('cover_letters').insert(letter).select().single();
    return must(data as CoverLetter | null, error, 'addCoverLetter');
  }

  // ─── Interview Preps ────────────────────────────────────────────────────────
  static async getInterviewPreps(caseId?: string): Promise<InterviewPrep[]> {
    let q = db().from('interview_preps').select('*');
    if (caseId) q = q.eq('case_id', caseId);
    const { data, error } = await q.order('generated_at', { ascending: false });
    if (error) throw new Error(`getInterviewPreps: ${error.message}`);
    return (data as InterviewPrep[]) || [];
  }

  static async addInterviewPrep(prep: Omit<InterviewPrep, 'id' | 'generated_at'>): Promise<InterviewPrep> {
    const { data, error } = await db().from('interview_preps').insert(prep).select().single();
    return must(data as InterviewPrep | null, error, 'addInterviewPrep');
  }

  // ─── Agents & Referrals ─────────────────────────────────────────────────────
  static async getAgents(): Promise<Agent[]> {
    const { data, error } = await db().from('agents').select('*').order('created_at', { ascending: true });
    if (error) throw new Error(`getAgents: ${error.message}`);
    return (data as Agent[]) || [];
  }

  static async addAgent(agent: Omit<Agent, 'id' | 'created_at'>): Promise<Agent> {
    const { data, error } = await db().from('agents').insert(agent).select().single();
    return must(data as Agent | null, error, 'addAgent');
  }

  static async getReferrals(agentId?: string): Promise<Referral[]> {
    let q = db().from('referrals').select('*');
    if (agentId) q = q.eq('agent_id', agentId);
    const { data, error } = await q.order('referred_at', { ascending: false });
    if (error) throw new Error(`getReferrals: ${error.message}`);
    return (data as Referral[]) || [];
  }

  // ─── Appointments ───────────────────────────────────────────────────────────
  static async getAppointments(): Promise<Appointment[]> {
    const { data, error } = await db().from('appointments').select('*').order('scheduled_at', { ascending: true });
    if (error) throw new Error(`getAppointments: ${error.message}`);
    return (data as Appointment[]) || [];
  }

  static async listAppointmentsByMonth(yyyymm: string): Promise<Appointment[]> {
    const [yearStr, monthStr] = yyyymm.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);

    const start = `${yyyymm}-01T00:00:00.000Z`;
    
    let nextYear = year;
    let nextMonth = month + 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const nextMonthStr = nextMonth.toString().padStart(2, '0');
    const end = `${nextYear}-${nextMonthStr}-01T00:00:00.000Z`;

    const { data, error } = await db()
      .from('appointments')
      .select('*')
      .gte('scheduled_at', start)
      .lt('scheduled_at', end)
      .order('scheduled_at', { ascending: true });
      
    if (error) throw new Error(`listAppointmentsByMonth: ${error.message}`);
    return (data as Appointment[]) || [];
  }

  static async addAppointment(appt: Omit<Appointment, 'id'>): Promise<Appointment> {
    const { data, error } = await db().from('appointments').insert(appt).select().single();
    return must(data as Appointment | null, error, 'addAppointment');
  }

  static async updateAppointment(id: string, patch: Partial<Omit<Appointment, 'id'>>): Promise<Appointment> {
    const { data, error } = await db().from('appointments').update(patch).eq('id', id).select().single();
    return must(data as Appointment | null, error, 'updateAppointment');
  }

  static async deleteAppointment(id: string): Promise<void> {
    const { error } = await db().from('appointments').delete().eq('id', id);
    if (error) throw new Error(`deleteAppointment: ${error.message}`);
  }

  // ─── WhatsApp Messages ──────────────────────────────────────────────────────
  static async getMessages(): Promise<WhatsappMessage[]> {
    const { data, error } = await db().from('whatsapp_messages').select('*').order('sent_at', { ascending: false });
    if (error) throw new Error(`getMessages: ${error.message}`);
    return (data as WhatsappMessage[]) || [];
  }

  static async listMessagesByCase(caseId: string): Promise<WhatsappMessage[]> {
    const { data, error } = await db()
      .from('whatsapp_messages')
      .select('*')
      .eq('case_id', caseId)
      .order('sent_at', { ascending: false });
    if (error) throw new Error(`listMessagesByCase: ${error.message}`);
    return (data as WhatsappMessage[]) || [];
  }

  static async addMessage(
    msg: Omit<WhatsappMessage, 'id' | 'sent_at' | 'simulated'>
  ): Promise<WhatsappMessage> {
    const { data, error } = await db()
      .from('whatsapp_messages')
      .insert({ ...msg, simulated: true })
      .select()
      .single();
    return must(data as WhatsappMessage | null, error, 'addMessage');
  }
}
