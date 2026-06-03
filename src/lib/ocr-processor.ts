import { z } from 'zod';

// Zod schemas for structured document extractions
export const PassportSchema = z.object({
  passportNumber: z.string().min(5),
  name: z.string().min(2),
  dob: z.string(),
  nationality: z.string(),
  expiryDate: z.string(),
  confidence: z.number().min(0).max(100),
});

export const BankStatementSchema = z.object({
  accountHolder: z.string().min(2),
  accountNumber: z.string().min(5),
  averageBalance: z.number(),
  closingBalance: z.number(),
  confidence: z.number().min(0).max(100),
});

export const SalarySlipSchema = z.object({
  employer: z.string().min(2),
  salary: z.number(),
  month: z.string(),
  confidence: z.number().min(0).max(100),
});

export const ITRSchema = z.object({
  assessmentYear: z.string(),
  totalIncome: z.number(),
  confidence: z.number().min(0).max(100),
});

export class OCRExtractionService {
  /**
   * Simulate or call LLM structured endpoints to extract fields from documents.
   * If API keys are missing, uses fallback mock responses mapped to document type.
   */
  static async extract(fileUrl: string, docType: string): Promise<Record<string, { value: string; confidence: number }>> {
    // In production: Call OpenAI/Claude vision APIs passing document url.
    // For local dev/mock simulation:
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (docType === 'Passport') {
      return {
        'Passport Number': { value: 'P9876543', confidence: 99.5 },
        'Name': { value: 'JANE SMITH', confidence: 98.1 },
        'DOB': { value: '1990-10-22', confidence: 99.0 },
        'Nationality': { value: 'Indian', confidence: 99.2 },
        'Expiry Date': { value: '2032-12-05', confidence: 97.4 },
      };
    }

    if (docType === 'Bank Statement') {
      return {
        'Account Holder': { value: 'JANE SMITH', confidence: 95.0 },
        'Account Number': { value: '1234567890', confidence: 99.8 },
        'Average Balance': { value: '124500', confidence: 94.0 },
        'Closing Balance': { value: '143200', confidence: 97.8 },
      };
    }

    if (docType === 'Salary Slip') {
      return {
        'Employer': { value: 'EasyStay Tech Ltd', confidence: 98.0 },
        'Salary': { value: '75000', confidence: 99.0 },
        'Month': { value: 'May 2026', confidence: 95.0 },
      };
    }

    if (docType === 'ITR') {
      return {
        'Assessment Year': { value: '2025-2026', confidence: 99.0 },
        'Total Income': { value: '900000', confidence: 98.0 },
      };
    }

    return {};
  }
}
