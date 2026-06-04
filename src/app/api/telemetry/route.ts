import { NextResponse } from 'next/server';
import { VCMSDB } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const [cases, users, documents, corrections, extractions] = await Promise.all([
      VCMSDB.getCases(),
      VCMSDB.getUsers(),
      VCMSDB.getDocuments(),
      VCMSDB.getCorrections().catch(() => []),
      VCMSDB.getExtractions().catch(() => [])
    ]);

    // 1. Calculate KPI Metrics
    const totalCases = cases.length;
    const rejectedCases = cases.filter(c => c.status === 'Rejected').length;
    const failureRate = totalCases > 0 ? ((rejectedCases / totalCases) * 100).toFixed(1) : '0.0';

    // Calculate actual average review speed from the documents table
    const reviewedDocs = documents.filter(d => d.review_status === 'approved' || d.review_status === 'rejected');
    let avgReviewSpeed = '0.0';
    if (reviewedDocs.length > 0) {
      const totalDuration = reviewedDocs.reduce((sum, d) => {
        const start = new Date(d.uploaded_at).getTime();
        const end = new Date(d.updated_at).getTime();
        return sum + Math.max(0, end - start);
      }, 0);
      const avgMinutes = (totalDuration / (1000 * 60)) / reviewedDocs.length;
      avgReviewSpeed = avgMinutes.toFixed(1);
    }

    // Processed today (count only real cases created today)
    const today = new Date().toDateString();
    const processedToday = cases.filter(c => new Date(c.created_at || '').toDateString() === today).length;

    // AI scrap rate (percentage of extractions that did not require correction)
    const totalExts = extractions.length;
    const totalCorrs = corrections.length;
    const aiScrapRate = totalExts > 0 ? (((totalExts - totalCorrs) / totalExts) * 100).toFixed(1) : '100.0';

    // 2. Average Document Review Time by Type (calculated dynamically from documents)
    const docTypes = ['Bank Statement', 'Income Tax Return (ITR)', 'Salary Slips', 'Passport Scan', 'Travel Itinerary'];
    const reviewTimeData = docTypes.map((type, idx) => {
      const typeDocs = documents.filter(d => d.document_type?.toLowerCase().includes(type.split(' ')[0].toLowerCase()));
      const reviewed = typeDocs.filter(d => d.review_status === 'approved' || d.review_status === 'rejected');
      let value = 0;
      if (reviewed.length > 0) {
        const totalDuration = reviewed.reduce((sum, d) => {
          const start = new Date(d.uploaded_at).getTime();
          const end = new Date(d.updated_at).getTime();
          return sum + Math.max(0, end - start);
        }, 0);
        value = parseFloat(((totalDuration / (1000 * 60)) / reviewed.length).toFixed(1));
      }
      
      const colors = ['bg-m-red', 'bg-white', 'bg-m-blue-dark', 'bg-m-blue-light', 'bg-muted'];
      const units = ['min', 'min', 'min', 'min', 'min'];
      return {
        label: type,
        value: value,
        color: colors[idx] || 'bg-white',
        unit: units[idx] || 'min'
      };
    });

    // 3. Failure rates by Country (dynamic rejection rates from actual cases)
    const uniqueCountries = Array.from(new Set(cases.map(c => c.country))).filter(Boolean);
    const failureRateData = uniqueCountries.map(country => {
      const countryCases = cases.filter(c => c.country === country);
      const rejected = countryCases.filter(c => c.status === 'Rejected').length;
      const rate = countryCases.length > 0 ? Math.round((rejected / countryCases.length) * 100) : 0;

      let color = 'bg-emerald-500';
      if (rate >= 20) color = 'bg-m-red';
      else if (rate >= 10) color = 'bg-amber-500';

      return { label: country, rate, color };
    }).sort((a, b) => b.rate - a.rate);

    // 4. Officer load data (dynamic load count from cases)
    const officerLoadData = users.map((user, idx) => {
      const load = cases.filter(c => c.assigned_user === user.id && ['Documentation Pending', 'Under Review', 'Ready for Submission', 'Submitted'].includes(c.status)).length;
      const max = user.role === 'admin' ? 10 : 20;
      
      const colors = ['bg-m-blue-light', 'bg-m-blue-dark', 'bg-white'];
      return {
        name: user.name,
        load: load,
        max,
        role: user.role === 'document_reviewer' ? 'Doc Reviewer' : user.role === 'admin' ? 'Admin / Officer' : 'Visa Officer',
        color: colors[idx] || 'bg-white'
      };
    });

    return NextResponse.json({
      metrics: {
        avgReviewSpeed,
        failureRate,
        processedToday,
        aiScrapRate
      },
      reviewTimeData,
      failureRateData,
      officerLoadData
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error fetching telemetry data:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
