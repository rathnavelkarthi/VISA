import { NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';
import { WHATSAPP_TEMPLATES, renderTemplate } from '@/lib/whatsapp-templates';

export const runtime = 'nodejs';

export async function POST() {
  const now = Date.now();
  const horizon = now + 48 * 3600 * 1000;
  const allAppointments = await VCMSDB.getAppointments();
  const appointments = allAppointments.filter(a => {
    const t = new Date(a.scheduled_at).getTime();
    return a.status === 'scheduled' && t >= now && t <= horizon;
  });
  const applicants = await VCMSDB.getApplicants();
  const cases = await VCMSDB.getCases();
  const created: Awaited<ReturnType<typeof VCMSDB.addMessage>>[] = [];

  for (const a of appointments) {
    const c = cases.find(x => x.id === a.case_id);
    if (!c) continue;
    const applicant = applicants.find(p => p.id === c.applicant_id);
    if (!applicant) continue;
    // Find missing checklist items
    const checklist = await VCMSDB.getChecklistItems(a.case_id);
    const missing = checklist.filter(i => i.status === 'Missing' && i.mandatory === 'Yes').map(i => i.document_name);

    const slug = applicant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    // Appointment reminder
    const tpl = WHATSAPP_TEMPLATES.find(t => t.id === 'APPOINTMENT_REMINDER')!;
    const body = renderTemplate(tpl, {
      applicant_name: applicant.name,
      appointment_date: new Date(a.scheduled_at).toLocaleString('en-IN'),
      appointment_type: a.type.toUpperCase(),
      portal_link: `/portal/${slug}`
    });
    created.push(await VCMSDB.addMessage({ case_id: a.case_id, applicant_phone: applicant.phone, template_id: tpl.id, body }));

    // Missing-docs nudge (if any)
    if (missing.length) {
      const mtpl = WHATSAPP_TEMPLATES.find(t => t.id === 'MISSING_DOCS')!;
      const mbody = renderTemplate(mtpl, {
        applicant_name: applicant.name,
        missing_docs: missing.join(', '),
        portal_link: `/portal/${slug}`
      });
      created.push(await VCMSDB.addMessage({ case_id: a.case_id, applicant_phone: applicant.phone, template_id: mtpl.id, body: mbody }));
    }
  }

  return NextResponse.json({ generated: created.length, messages: created }, { status: 201 });
}
