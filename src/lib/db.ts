import { supabase } from './supabase';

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
  created_at: string;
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
}

export interface ChecklistItem {
  id: string;
  case_id: string;
  document_name: string;
  status: 'Missing' | 'Uploaded' | 'Under Review' | 'Approved' | 'Rejected';
  verified_by?: string | null;
  verified_at?: string | null;
}

export interface DocumentRecord {
  id: string;
  case_id: string;
  document_type: string;
  file_url: string;
  ocr_status: 'pending' | 'processing' | 'completed' | 'failed';
  review_status: 'pending' | 'under_review' | 'approved' | 'rejected';
  uploaded_at: string;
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

// Default requirement templates
export const checklistTemplates = [
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Passport', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Bank Statement', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'ITR', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Salary Slip', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Employment Letter', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Leave Letter', required: false },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Travel Itinerary', required: true },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Hotel Booking', required: false },
  { country: 'Australia', visa_type: 'Tourist', document_name: 'Cover Letter', required: true },

  { country: 'Canada', visa_type: 'Tourist', document_name: 'Passport', required: true },
  { country: 'Canada', visa_type: 'Tourist', document_name: 'Bank Statement', required: true },
  { country: 'Canada', visa_type: 'Tourist', document_name: 'ITR', required: true },
  { country: 'Canada', visa_type: 'Tourist', document_name: 'Employment Letter', required: true },
  { country: 'Canada', visa_type: 'Tourist', document_name: 'Hotel Booking', required: true },
  { country: 'Canada', visa_type: 'Tourist', document_name: 'Travel Itinerary', required: true },

  { country: 'UK', visa_type: 'Visitor', document_name: 'Passport', required: true },
  { country: 'UK', visa_type: 'Visitor', document_name: 'Bank Statement', required: true },
  { country: 'UK', visa_type: 'Visitor', document_name: 'ITR', required: true },
  { country: 'UK', visa_type: 'Visitor', document_name: 'Salary Slip', required: true },
  { country: 'UK', visa_type: 'Visitor', document_name: 'Employment Letter', required: true },
  { country: 'UK', visa_type: 'Visitor', document_name: 'Travel Itinerary', required: true },
];

// Seed initial mock data
const initialUsers: User[] = [
  { id: 'u1', name: 'Priya Kumar', email: 'priya@easystay.com', role: 'visa_officer', created_at: new Date().toISOString() },
  { id: 'u2', name: 'Amit Shah', email: 'amit@easystay.com', role: 'document_reviewer', created_at: new Date().toISOString() },
  { id: 'u3', name: 'Sarah Connor', email: 'sarah@easystay.com', role: 'admin', created_at: new Date().toISOString() },
];

const initialApplicants: Applicant[] = [
  {
    id: 'a1',
    name: 'John Doe',
    passport_number: 'L1234567',
    dob: '1985-05-15',
    nationality: 'Indian',
    phone: '+91 98765 43210',
    email: 'john.doe@gmail.com',
    address: '123 Main Street, Bangalore, Karnataka, India',
    created_at: new Date().toISOString(),
  },
  {
    id: 'a2',
    name: 'Jane Smith',
    passport_number: 'P9876543',
    dob: '1990-10-22',
    nationality: 'Indian',
    phone: '+91 98765 55555',
    email: 'jane.smith@yahoo.com',
    address: '456 Oak Avenue, Mumbai, Maharashtra, India',
    created_at: new Date().toISOString(),
  },
];

const initialCases: VisaCase[] = [
  {
    id: 'c1',
    applicant_id: 'a1',
    country: 'Australia',
    visa_type: 'Tourist',
    status: 'Documentation Pending',
    assigned_user: 'u1',
    travel_date: '2026-08-15',
    created_at: new Date().toISOString(),
  },
  {
    id: 'c2',
    applicant_id: 'a2',
    country: 'UK',
    visa_type: 'Visitor',
    status: 'Under Review',
    assigned_user: 'u1',
    travel_date: '2026-09-10',
    created_at: new Date().toISOString(),
  },
];

const initialChecklistItems: ChecklistItem[] = [
  { id: 'cli1', case_id: 'c1', document_name: 'Passport', status: 'Missing' },
  { id: 'cli2', case_id: 'c1', document_name: 'Bank Statement', status: 'Missing' },
  { id: 'cli3', case_id: 'c1', document_name: 'ITR', status: 'Missing' },
  { id: 'cli4', case_id: 'c1', document_name: 'Salary Slip', status: 'Missing' },
  { id: 'cli5', case_id: 'c1', document_name: 'Employment Letter', status: 'Missing' },
  { id: 'cli6', case_id: 'c1', document_name: 'Leave Letter', status: 'Missing' },
  { id: 'cli7', case_id: 'c1', document_name: 'Travel Itinerary', status: 'Missing' },
  { id: 'cli8', case_id: 'c1', document_name: 'Hotel Booking', status: 'Missing' },
  { id: 'cli9', case_id: 'c1', document_name: 'Cover Letter', status: 'Missing' },

  { id: 'cli10', case_id: 'c2', document_name: 'Passport', status: 'Approved', verified_by: 'u2', verified_at: new Date().toISOString() },
  { id: 'cli11', case_id: 'c2', document_name: 'Bank Statement', status: 'Under Review' },
  { id: 'cli12', case_id: 'c2', document_name: 'ITR', status: 'Missing' },
  { id: 'cli13', case_id: 'c2', document_name: 'Salary Slip', status: 'Uploaded' },
  { id: 'cli14', case_id: 'c2', document_name: 'Employment Letter', status: 'Approved', verified_by: 'u2', verified_at: new Date().toISOString() },
  { id: 'cli15', case_id: 'c2', document_name: 'Travel Itinerary', status: 'Missing' },
];

const initialDocuments: DocumentRecord[] = [
  {
    id: 'd1',
    case_id: 'c2',
    document_type: 'Passport',
    file_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    ocr_status: 'completed',
    review_status: 'approved',
    uploaded_at: new Date().toISOString(),
  },
  {
    id: 'd2',
    case_id: 'c2',
    document_type: 'Bank Statement',
    file_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    ocr_status: 'completed',
    review_status: 'pending',
    uploaded_at: new Date().toISOString(),
  },
];

const initialExtractions: OCRExtraction[] = [
  { id: 'e1', document_id: 'd1', field_name: 'Passport Number', field_value: 'P9876543', confidence_score: 99.5 },
  { id: 'e2', document_id: 'd1', field_name: 'Name', field_value: 'JANE SMITH', confidence_score: 98.1 },
  { id: 'e3', document_id: 'd1', field_name: 'DOB', field_value: '1990-10-22', confidence_score: 99.0 },
  { id: 'e4', document_id: 'd1', field_name: 'Nationality', field_value: 'Indian', confidence_score: 99.2 },
  { id: 'e5', document_id: 'd1', field_name: 'Expiry Date', field_value: '2032-12-05', confidence_score: 97.4 },

  { id: 'e6', document_id: 'd2', field_name: 'Account Holder', field_value: 'JANE SMITH', confidence_score: 95.0 },
  { id: 'e7', document_id: 'd2', field_name: 'Account Number', field_value: '1234567890', confidence_score: 99.8 },
  { id: 'e8', document_id: 'd2', field_name: 'Average Balance', field_value: '124500', confidence_score: 94.0 },
  { id: 'e9', document_id: 'd2', field_name: 'Closing Balance', field_value: '143200', confidence_score: 97.8 },
];

const initialNotes: CaseNote[] = [
  { id: 'n1', case_id: 'c2', note: 'Large deposit detected on bank statement page 2. Explanation requested.', created_by: 'u1', created_at: new Date().toISOString() },
];

// Helper to get storage keys
const getStorageItem = <T>(key: string, initialData: T): T => {
  if (typeof window === 'undefined') return initialData;
  const item = localStorage.getItem(`vcms_${key}`);
  if (!item) {
    localStorage.setItem(`vcms_${key}`, JSON.stringify(initialData));
    return initialData;
  }
  return JSON.parse(item) as T;
};

const setStorageItem = <T>(key: string, data: T): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`vcms_${key}`, JSON.stringify(data));
};

export class VCMSDB {
  static getUsers(): User[] {
    return getStorageItem('users', initialUsers);
  }

  static getApplicants(): Applicant[] {
    return getStorageItem('applicants', initialApplicants);
  }

  static addApplicant(applicant: Omit<Applicant, 'id' | 'created_at'>): Applicant {
    const list = this.getApplicants();
    const newApplicant: Applicant = {
      ...applicant,
      id: 'a_' + Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString(),
    };
    list.push(newApplicant);
    setStorageItem('applicants', list);
    return newApplicant;
  }

  static getCases(): VisaCase[] {
    return getStorageItem('cases', initialCases);
  }

  static getCaseById(id: string): VisaCase | undefined {
    return this.getCases().find(c => c.id === id);
  }

  static addCase(visaCase: Omit<VisaCase, 'id' | 'created_at' | 'status'>): VisaCase {
    const list = this.getCases();
    const newCase: VisaCase = {
      ...visaCase,
      id: 'c_' + Math.random().toString(36).substr(2, 9),
      status: 'Documentation Pending',
      created_at: new Date().toISOString(),
    };
    list.push(newCase);
    setStorageItem('cases', list);

    // Auto-generate checklist items based on country & visa type
    const templates = checklistTemplates.filter(
      t => t.country === visaCase.country && t.visa_type === visaCase.visa_type
    );
    const checklistItems = this.getChecklistItems();
    templates.forEach(t => {
      checklistItems.push({
        id: 'cli_' + Math.random().toString(36).substr(2, 9),
        case_id: newCase.id,
        document_name: t.document_name,
        status: 'Missing',
      });
    });
    setStorageItem('checklist_items', checklistItems);

    return newCase;
  }

  static updateCaseStatus(id: string, status: VisaCase['status']): VisaCase {
    const list = this.getCases();
    const caseIndex = list.findIndex(c => c.id === id);
    if (caseIndex !== -1) {
      list[caseIndex].status = status;
      setStorageItem('cases', list);
      return list[caseIndex];
    }
    throw new Error('Case not found');
  }

  static getChecklistItems(caseId?: string): ChecklistItem[] {
    const items = getStorageItem('checklist_items', initialChecklistItems);
    if (caseId) {
      return items.filter(i => i.case_id === caseId);
    }
    return items;
  }

  static updateChecklistStatus(id: string, status: ChecklistItem['status'], userId?: string): ChecklistItem {
    const list = this.getChecklistItems();
    const itemIndex = list.findIndex(i => i.id === id);
    if (itemIndex !== -1) {
      list[itemIndex].status = status;
      if (status === 'Approved' || status === 'Rejected') {
        list[itemIndex].verified_by = userId || 'u1';
        list[itemIndex].verified_at = new Date().toISOString();
      }
      setStorageItem('checklist_items', list);
      return list[itemIndex];
    }
    throw new Error('Checklist item not found');
  }

  static getDocuments(caseId?: string): DocumentRecord[] {
    const docs = getStorageItem('documents', initialDocuments);
    if (caseId) {
      return docs.filter(d => d.case_id === caseId);
    }
    return docs;
  }

  static getDocumentById(id: string): DocumentRecord | undefined {
    return this.getDocuments().find(d => d.id === id);
  }

  static addDocument(caseId: string, type: string, fileUrl: string): DocumentRecord {
    const list = this.getDocuments();
    const newDoc: DocumentRecord = {
      id: 'd_' + Math.random().toString(36).substr(2, 9),
      case_id: caseId,
      document_type: type,
      file_url: fileUrl,
      ocr_status: 'pending',
      review_status: 'pending',
      uploaded_at: new Date().toISOString(),
    };
    list.push(newDoc);
    setStorageItem('documents', list);

    // Mark the checklist item as Uploaded
    const checklist = this.getChecklistItems(caseId);
    const item = checklist.find(i => i.document_name === type);
    if (item) {
      this.updateChecklistStatus(item.id, 'Uploaded');
    }

    return newDoc;
  }

  static getExtractions(docId?: string): OCRExtraction[] {
    const list = getStorageItem('extractions', initialExtractions);
    if (docId) {
      return list.filter(e => e.document_id === docId);
    }
    return list;
  }

  static addExtraction(extraction: Omit<OCRExtraction, 'id'>): OCRExtraction {
    const list = this.getExtractions();
    const newExt: OCRExtraction = {
      ...extraction,
      id: 'e_' + Math.random().toString(36).substr(2, 9),
    };
    list.push(newExt);
    setStorageItem('extractions', list);
    return newExt;
  }

  static updateExtractionValue(id: string, value: string): OCRExtraction {
    const list = this.getExtractions();
    const idx = list.findIndex(e => e.id === id);
    if (idx !== -1) {
      list[idx].field_value = value;
      setStorageItem('extractions', list);
      return list[idx];
    }
    throw new Error('Extraction field not found');
  }

  static getCorrections(): OCRCorrection[] {
    return getStorageItem('corrections', []);
  }

  static addCorrection(correction: Omit<OCRCorrection, 'id' | 'corrected_at'>): OCRCorrection {
    const list = this.getCorrections();
    const newCorr: OCRCorrection = {
      ...correction,
      id: 'corr_' + Math.random().toString(36).substr(2, 9),
      corrected_at: new Date().toISOString(),
    };
    list.push(newCorr);
    setStorageItem('corrections', list);
    return newCorr;
  }

  static getNotes(caseId?: string): CaseNote[] {
    const list = getStorageItem('notes', initialNotes);
    if (caseId) {
      return list.filter(n => n.case_id === caseId).sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  }

  static addNote(caseId: string, note: string, userId: string): CaseNote {
    const list = this.getNotes();
    const newNote: CaseNote = {
      id: 'n_' + Math.random().toString(36).substr(2, 9),
      case_id: caseId,
      note,
      created_by: userId,
      created_at: new Date().toISOString(),
    };
    list.push(newNote);
    setStorageItem('notes', list);
    return newNote;
  }
}
