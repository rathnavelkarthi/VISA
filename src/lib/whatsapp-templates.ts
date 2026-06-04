export interface WhatsappTemplate {
  id: string;
  name: string;
  body: string;
}

// Tokens: {{applicant_name}}, {{missing_docs}}, {{appointment_date}}, {{appointment_type}}, {{portal_link}}
export const WHATSAPP_TEMPLATES: WhatsappTemplate[] = [
  {
    id: 'PORTAL_UPLOAD_LINK',
    name: 'Portal Upload Link',
    body: 'Hello {{applicant_name}}, please use this secure link to upload the documents required for your visa application: {{portal_link}}'
  },
  {
    id: 'PASSPORT_PENDING',
    name: 'Passport Pending',
    body: 'Hello {{applicant_name}}, your Passport copy is still pending. Please upload it here: {{portal_link}}'
  },
  {
    id: 'BANK_STATEMENT_PENDING',
    name: 'Bank Statement Pending',
    body: 'Hello {{applicant_name}}, please upload your bank statements (last 6 months) here: {{portal_link}}'
  },
  {
    id: 'MISSING_DOCS',
    name: 'Missing Documents',
    body: 'Hello {{applicant_name}}, the following documents are still pending: {{missing_docs}}. Upload here: {{portal_link}}'
  },
  {
    id: 'APPOINTMENT_REMINDER',
    name: 'Appointment Reminder',
    body: 'Hello {{applicant_name}}, reminder: your {{appointment_type}} appointment is on {{appointment_date}}. Reply STOP to opt out.'
  },
  {
    id: 'INTERVIEW_PREP',
    name: 'Interview Preparation',
    body: 'Hello {{applicant_name}}, your interview is on {{appointment_date}}. Review your prep questions here: {{portal_link}}/interview'
  },
  {
    id: 'BIOMETRICS_REMINDER',
    name: 'Biometrics Reminder',
    body: 'Hello {{applicant_name}}, biometrics scheduled {{appointment_date}}. Please arrive 15 min early with original passport.'
  }
];

export function renderTemplate(
  template: WhatsappTemplate,
  ctx: { applicant_name: string; missing_docs?: string; appointment_date?: string; appointment_type?: string; portal_link?: string }
): string {
  return template.body
    .replaceAll('{{applicant_name}}', ctx.applicant_name)
    .replaceAll('{{missing_docs}}', ctx.missing_docs || '(checklist items)')
    .replaceAll('{{appointment_date}}', ctx.appointment_date || '(scheduled date)')
    .replaceAll('{{appointment_type}}', ctx.appointment_type || 'visa')
    .replaceAll('{{portal_link}}', ctx.portal_link || '');
}
