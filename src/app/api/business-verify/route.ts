import { NextRequest } from 'next/server';

const FC_KEY = 'fc-cbe620aec07949b68e148f07dbb48051';
const FC_BASE = 'https://api.firecrawl.dev/v1';

// ─── Firecrawl helpers ───────────────────────────────────────────────────────

async function fcSearch(query: string, limit = 5): Promise<any[]> {
  try {
    const r = await fetch(`${FC_BASE}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${FC_KEY}` },
      body: JSON.stringify({ query, limit, scrapeOptions: { formats: ['markdown'] } }),
    });
    if (!r.ok) return [];
    const d = await r.json();
    return d.data || [];
  } catch { return []; }
}

async function fcScrape(url: string): Promise<string> {
  try {
    const r = await fetch(`${FC_BASE}/scrape`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${FC_KEY}` },
      body: JSON.stringify({ url, formats: ['markdown'] }),
    });
    if (!r.ok) return '';
    const d = await r.json();
    return d.data?.markdown || d.markdown || '';
  } catch { return ''; }
}

// ─── Extractors ──────────────────────────────────────────────────────────────

const EMAIL_RX = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RX = /(\+?[0-9][\d\s\-(). ]{6,14}[0-9])/g;
const EMAIL_NOISE = ['noreply', 'no-reply', 'example', 'privacy', 'legal', 'support@', 'info@', 'admin@', '.png', '.jpg', 'sentry', 'wix'];
const ADDRESS_RX = /\d+[\w\s,.\-]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Plaza|Square|Floor|Suite|Ste|Building|Tower)[^\n]{0,80}/gi;
const REG_RX = /(?:registration|registered|company\s*(?:number|no|reg)|CIN|EIN|LLC|Inc|Corp|Ltd|GmbH|PLC)[^\n]{0,80}/gi;
const PHONE_INTL = /(?:\+1[\s\-]?\(?[0-9]{3}\)?[\s\-][0-9]{3}[\s\-][0-9]{4}|\+44[\s\-][0-9\s]{9,}|\+49[\s\-][0-9\s]{9,}|\+61[\s\-][0-9\s]{9,})/g;

// Host-contact role keywords — the person who would sign/host a business visitor
const HOST_ROLE_KEYWORDS = [
  'global mobility', 'travel coordinator', 'office manager', 'office administrator',
  'executive assistant', 'executive director', 'chief of staff', 'hr business partner',
  'relocation', 'corporate travel', 'visitor coordinator', 'operations manager',
  'director of operations', 'facilities manager', 'site hr', 'country hr', 'hr director',
  'managing director', 'chief executive', 'president', 'vice president', 'head of hr',
  'people partner', 'head of people',
];

function extractEmails(text: string): string[] {
  return [...new Set((text.match(EMAIL_RX) || [])
    .filter(e => !EMAIL_NOISE.some(n => e.toLowerCase().includes(n))))];
}

function extractPhones(text: string): string[] {
  const all = [...(text.match(PHONE_RX) || []), ...(text.match(PHONE_INTL) || [])];
  return [...new Set(all.map(p => p.trim()).filter(p => {
    const digits = p.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }))];
}

function extractAddress(text: string): string | null {
  const m = text.match(ADDRESS_RX);
  return m ? m[0].replace(/\n/g, ' ').trim() : null;
}

function extractRegistration(text: string): string | null {
  const m = text.match(REG_RX);
  return m ? m[0].trim() : null;
}

function extractPersonName(text: string): string | null {
  const patterns = [
    // "Name - Global Mobility Director" or "Name | Office Manager"
    /([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\s*[-–|·,]\s*(?:Global Mobility|Travel Coordinator|Office Manager|Executive Director|Executive Assistant|HR Director|Managing Director|President|VP|Vice President|Director|Chief)/i,
    // "Global Mobility: Name" or "Contact: Name"
    /(?:Global Mobility|Travel Coordinator|Office Manager|HR Director|Contact Person|Hosted by|Contact)\s*[:\-]\s*([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})/i,
    // LinkedIn profile format: standalone name line near role keyword
    /^([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\s*$/m,
  ];
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m?.[1] && m[1].length > 4 && m[1].length < 50) return m[1];
  }
  return null;
}

function extractJobTitle(text: string): string | null {
  for (const kw of HOST_ROLE_KEYWORDS) {
    const rx = new RegExp(`([^\\n]{0,50}${kw}[^\\n]{0,50})`, 'gi');
    const m = text.match(rx);
    if (m) return m[0].trim();
  }
  return null;
}

function guessEmails(name: string, domain: string): string[] {
  const parts = name.toLowerCase().trim().split(/\s+/);
  if (parts.length < 2) return [];
  const [first, ...rest] = parts;
  const last = rest[rest.length - 1];
  return [
    `${first}.${last}@${domain}`,
    `${first[0]}.${last}@${domain}`,
    `${first}@${domain}`,
    `${last}.${first}@${domain}`,
    `${first}${last}@${domain}`,
  ];
}

// ─── Route ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  const xform = new TransformStream();
  const writer = xform.writable.getWriter();

  let chain = Promise.resolve();
  const send = (event: string, data: object) => {
    chain = chain.then(async () => {
      await writer.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
    });
    return chain;
  };

  (async () => {
    try {
      const body = await req.json();
      const hostCompany: string  = (body.hostCompany || '').trim();
      const hostCity: string     = (body.hostCity || '').trim();
      const hostCountry: string  = (body.hostCountry || '').trim();
      const senderCompany: string= (body.senderCompany || '').trim();
      const purposeOfVisit: string = (body.purpose || '').trim();

      if (!hostCompany) { await send('error', { message: 'Host company name is required.' }); return; }

      const location = [hostCity, hostCountry].filter(Boolean).join(', ');

      await send('log', { msg: `Starting Business Visit Verification for "${hostCompany}" in ${location || 'unspecified location'}`, phase: 0 });

      // ══════════════════════════════════════════════════════════════════════
      // PHASE 1 — Verify host company exists (official website, registration, address)
      // ══════════════════════════════════════════════════════════════════════
      await send('phase', { n: 1, label: 'Verifying Host Company' });
      await send('log', { msg: `[Phase 1] Checking if "${hostCompany}" is a registered, verifiable entity in ${location}...`, phase: 1 });

      const verifyResult = {
        exists: false,
        officialWebsite: null as string | null,
        officialDomain: null as string | null,
        address: null as string | null,
        phone: null as string | null,
        registrationNumber: null as string | null,
        linkedinCompanyPage: null as string | null,
        verificationSources: [] as string[],
      };

      // Search for official website and company info
      const verifyQueries = [
        `"${hostCompany}" official website "${location}" contact address phone`,
        `"${hostCompany}" "${hostCountry || hostCity}" company registration address headquarters`,
        `site:linkedin.com/company "${hostCompany}" "${location || hostCountry}"`,
      ];

      const verifyResults = (await Promise.all(verifyQueries.map(q => fcSearch(q, 4)))).flat();

      let companyDomain = '';
      for (const r of verifyResults) {
        const url: string = r.url || '';
        const content: string = r.markdown || r.content || '';
        const title: string = (r.title || '').toLowerCase();

        // LinkedIn company page
        if (url.includes('linkedin.com/company/') && !verifyResult.linkedinCompanyPage) {
          verifyResult.linkedinCompanyPage = url;
          verifyResult.exists = true;
          verifyResult.verificationSources.push('LinkedIn Company Page');
          await send('log', { msg: `[Phase 1] ✓ LinkedIn company page found: ${url}`, phase: 1 });
        }

        // Official website (not social media / directories)
        const SKIP_DOMAINS = ['linkedin', 'facebook', 'twitter', 'wikipedia', 'google', 'bing', 'indeed', 'glassdoor', 'crunchbase'];
        if (!SKIP_DOMAINS.some(d => url.includes(d)) && !companyDomain && url.startsWith('http')) {
          try {
            const u = new URL(url);
            companyDomain = u.hostname.replace('www.', '');
            verifyResult.officialWebsite = url;
            verifyResult.officialDomain = companyDomain;
            verifyResult.exists = true;
            verifyResult.verificationSources.push('Official Website');
            await send('log', { msg: `[Phase 1] ✓ Official domain found: ${companyDomain}`, phase: 1 });
          } catch { /* skip */ }
        }

        // Extract address, phone, registration
        if (content.length > 50) {
          if (!verifyResult.address) verifyResult.address = extractAddress(content);
          if (!verifyResult.phone) verifyResult.phone = extractPhones(content)[0] || null;
          if (!verifyResult.registrationNumber) verifyResult.registrationNumber = extractRegistration(content);
        }
      }

      // Try scraping the official website for more info
      if (verifyResult.officialWebsite && companyDomain) {
        const pagesToCheck = [
          `https://www.${companyDomain}/contact`,
          `https://www.${companyDomain}/about`,
          `https://www.${companyDomain}`,
        ];
        for (const url of pagesToCheck) {
          const content = await fcScrape(url);
          if (content.length > 100) {
            if (!verifyResult.address) verifyResult.address = extractAddress(content);
            if (!verifyResult.phone) verifyResult.phone = extractPhones(content)[0] || null;
            if (!verifyResult.registrationNumber) verifyResult.registrationNumber = extractRegistration(content);
            if (verifyResult.address || verifyResult.phone) break;
          }
        }
      }

      // Also scrape LinkedIn company page for address
      if (verifyResult.linkedinCompanyPage) {
        const liContent = await fcScrape(verifyResult.linkedinCompanyPage);
        if (!verifyResult.address) verifyResult.address = extractAddress(liContent);
        if (!verifyResult.phone) verifyResult.phone = extractPhones(liContent)[0] || null;
        if (liContent.length > 200) verifyResult.verificationSources.push('LinkedIn Scraped');
      }

      await send('company_verified', { result: verifyResult });
      await send('log', {
        msg: verifyResult.exists
          ? `[Phase 1] ✓ Company verified. Website: ${verifyResult.officialDomain || '—'} | Address: ${verifyResult.address || '—'}`
          : `[Phase 1] ⚠ Could not verify company "${hostCompany}" with certainty. May be private/unlisted.`,
        phase: 1,
      });

      // ══════════════════════════════════════════════════════════════════════
      // PHASE 2 — Find the HOST CONTACT (who will sign/receive the visitor)
      // ══════════════════════════════════════════════════════════════════════
      await send('phase', { n: 2, label: 'Finding Host Contact Person (Global Mobility / Travel / Admin)' });
      await send('log', { msg: `[Phase 2] Searching for the person who handles incoming business visitors at "${hostCompany}" in ${location}...`, phase: 2 });

      // These are the roles most likely to sign invitation letters / host visitors
      const hostRoleQueries = [
        // LinkedIn - exact role searches
        `site:linkedin.com/in "${hostCompany}" "global mobility" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "travel coordinator" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "office manager" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "executive assistant" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "hr director" OR "head of hr" OR "hr manager" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "managing director" OR "country manager" "${location}" -jobs`,
        `site:linkedin.com/in "${hostCompany}" "operations manager" OR "director of operations" "${location}" -jobs`,
        // Web — company team pages
        `"${hostCompany}" "${location}" "global mobility" OR "travel coordinator" OR "office manager" contact email -jobs`,
        `"${hostCompany}" "${location}" "who to contact" OR "contact person" business visit invitation -jobs`,
      ];

      const hostResults = (await Promise.all(hostRoleQueries.map(q => fcSearch(q, 4)))).flat();

      // Filter: only profiles, no job pages
      const JOB_PATTERNS = ['/jobs/', '/job/', '/careers/', '/apply', 'vacancy', 'jobdescription'];
      const JOB_TITLES = ['job opening', 'we are hiring', 'apply now', 'job description', 'open position', 'join us'];

      const filtered = hostResults.filter(r => {
        const u: string = r.url || '';
        const t = (r.title || '').toLowerCase();
        return u && !JOB_PATTERNS.some(p => u.includes(p)) && !JOB_TITLES.some(t2 => t.includes(t2));
      });

      await send('log', { msg: `[Phase 2] ${filtered.length} profile(s)/pages found after removing job listings.`, phase: 2 });

      const hostContacts: any[] = [];
      const seenUrls = new Set<string>();

      for (const r of filtered.slice(0, 10)) {
        const url: string = r.url;
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);

        let content = r.markdown || r.content || '';

        // Deep scrape LinkedIn profiles and company pages
        if (url.includes('linkedin.com/in/') || url.includes('linkedin.com/company/')) {
          await send('log', { msg: `[Phase 2] Deep scraping: ${url}`, phase: 2 });
          const scraped = await fcScrape(url);
          if (scraped.length > content.length) content = scraped;
        }

        const emails = extractEmails(content);
        const phones = extractPhones(content);
        const name = extractPersonName(content);
        const jobTitle = extractJobTitle(content);
        const address = extractAddress(content);
        const isLinkedIn = url.includes('linkedin.com/in/');

        // Score relevance: higher score = more likely to be the right person
        let relevanceScore = 0;
        if (isLinkedIn) relevanceScore += 3;
        if (name) relevanceScore += 2;
        if (emails.length) relevanceScore += 3;
        if (phones.length) relevanceScore += 2;
        if (jobTitle) relevanceScore += 2;
        if (content.toLowerCase().includes('global mobility')) relevanceScore += 3;
        if (content.toLowerCase().includes('invitation')) relevanceScore += 2;
        if (content.toLowerCase().includes('travel coordinator')) relevanceScore += 3;
        if (content.toLowerCase().includes('office manager')) relevanceScore += 2;
        if (content.toLowerCase().includes('managing director')) relevanceScore += 2;

        const confidence: 'high' | 'medium' | 'low' =
          relevanceScore >= 8 ? 'high' : relevanceScore >= 4 ? 'medium' : 'low';

        const contact = {
          url, name, jobTitle, emails, email: emails[0] || null, phone: phones[0] || null,
          address, snippet: content.slice(0, 500), confidence, isLinkedIn,
          synthesized: false,
        };

        hostContacts.push(contact);
        await send('host_contact', { contact });
        await send('log', {
          msg: `[Phase 2] ${name || 'Unknown'} | ${jobTitle || 'role unknown'} | ${emails[0] || 'no email'} [${confidence}]`,
          phase: 2,
        });
      }

      // ══════════════════════════════════════════════════════════════════════
      // PHASE 3 — Find the specific meeting contact (the person the applicant is meeting)
      // ══════════════════════════════════════════════════════════════════════
      await send('phase', { n: 3, label: 'Finding Meeting / Department Contact' });
      await send('log', { msg: `[Phase 3] Searching for department contacts / business counterparts at "${hostCompany}" in ${location}...`, phase: 3 });

      const meetingQueries: string[] = [];

      if (purposeOfVisit) {
        const dept = purposeOfVisit.toLowerCase().includes('tech') ? 'engineering OR technology OR software' :
                     purposeOfVisit.toLowerCase().includes('sales') ? 'sales OR business development' :
                     purposeOfVisit.toLowerCase().includes('finance') ? 'finance OR accounting' :
                     'senior management OR director OR head of department';
        meetingQueries.push(`site:linkedin.com/in "${hostCompany}" ${dept} "${location}" -jobs`);
      }

      meetingQueries.push(
        `site:linkedin.com/in "${hostCompany}" director OR "vice president" OR "department head" "${location}" -jobs`,
        `"${hostCompany}" "${location}" "business travel" OR "international visitor" contact person email`,
        `"${hostCompany}" "${location}" "point of contact" OR "POC" business meeting`,
      );

      const meetResults = (await Promise.all(meetingQueries.map(q => fcSearch(q, 3)))).flat();
      const meetFiltered = meetResults.filter(r => {
        const u = r.url || '';
        const t = (r.title || '').toLowerCase();
        return u && !JOB_PATTERNS.some(p => u.includes(p)) && !JOB_TITLES.some(t2 => t.includes(t2)) && !seenUrls.has(u);
      });

      await send('log', { msg: `[Phase 3] ${meetFiltered.length} department contact page(s) found.`, phase: 3 });

      for (const r of meetFiltered.slice(0, 5)) {
        const url: string = r.url;
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);

        let content = r.markdown || r.content || '';
        if (url.includes('linkedin.com/in/')) {
          const scraped = await fcScrape(url);
          if (scraped.length > content.length) content = scraped;
        }

        const emails = extractEmails(content);
        const phones = extractPhones(content);
        const name = extractPersonName(content);
        const jobTitle = extractJobTitle(content) || r.title || null;

        if (!name && !emails.length && !phones.length) continue;

        const contact = {
          url, name, jobTitle, emails, email: emails[0] || null, phone: phones[0] || null,
          address: null, snippet: content.slice(0, 500),
          confidence: (name && emails.length ? 'high' : name || emails.length ? 'medium' : 'low') as 'high' | 'medium' | 'low',
          isLinkedIn: url.includes('linkedin.com/in/'),
          synthesized: false,
        };

        hostContacts.push(contact);
        await send('host_contact', { contact });
        await send('log', { msg: `[Phase 3] ${name || 'Unknown'} | ${jobTitle || '—'} | ${emails[0] || 'no email'}`, phase: 3 });
      }

      // ══════════════════════════════════════════════════════════════════════
      // PHASE 4 — Email synthesis for any named contacts with no email
      // ══════════════════════════════════════════════════════════════════════
      await send('phase', { n: 4, label: 'Email Synthesis for Named Contacts' });
      const namedNoEmail = hostContacts.filter(c => c.name && !c.email);

      if (namedNoEmail.length > 0 && companyDomain) {
        await send('log', { msg: `[Phase 4] Synthesizing emails for ${namedNoEmail.length} named contact(s) using domain: ${companyDomain}`, phase: 4 });

        // Discover email pattern
        const patternResults = await fcSearch(`"@${companyDomain}" -noreply -info -support`, 5);
        let knownPattern = 'firstname.lastname';
        for (const r of patternResults) {
          const emails = extractEmails(r.markdown || r.content || '');
          const domainEmails = emails.filter(e => e.endsWith(`@${companyDomain}`));
          if (domainEmails.length > 0) {
            const local = domainEmails[0].split('@')[0];
            if (/^[a-z]\.[a-z]+$/.test(local)) { knownPattern = 'f.lastname'; break; }
            if (/^[a-z]+\.[a-z]+$/.test(local)) { knownPattern = 'firstname.lastname'; break; }
          }
        }
        await send('log', { msg: `[Phase 4] Email pattern: ${knownPattern} @${companyDomain}`, phase: 4 });

        for (const c of namedNoEmail) {
          const guessed = guessEmails(c.name, companyDomain);
          if (guessed.length > 0) {
            c.email = guessed[0];
            c.emails = guessed;
            c.synthesized = true;
            await send('host_contact', { contact: c });
            await send('log', { msg: `[Phase 4] Synthesized for ${c.name}: ${guessed.slice(0, 3).join(' | ')}`, phase: 4 });
          }
        }
      } else {
        await send('log', { msg: `[Phase 4] All contacts have emails or no company domain available.`, phase: 4 });
      }

      // ─── Final ────────────────────────────────────────────────────────────
      const highConf = hostContacts.filter(c => c.confidence === 'high').length;
      await send('log', { msg: `Verification complete. Company verified: ${verifyResult.exists}. ${hostContacts.length} contact(s) found, ${highConf} high confidence.`, phase: 4 });
      await send('done', { companyVerified: verifyResult.exists, totalContacts: hostContacts.length });

    } catch (err: any) {
      await send('error', { message: err.message || 'Unknown error' });
    } finally {
      await chain;
      await writer.close();
    }
  })();

  return new Response(xform.readable, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
