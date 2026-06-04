import { NextRequest } from 'next/server';

const FC_KEY = 'fc-cbe620aec07949b68e148f07dbb48051';
const FC_BASE = 'https://api.firecrawl.dev/v1';

// ─── Low-level Firecrawl calls ───────────────────────────────────────────────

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

// ─── Query Parser ────────────────────────────────────────────────────────────

function parseQuery(raw: string) {
  let q = raw.trim();
  const locMatch = q.match(/\bin\s+([A-Za-z\s,]+)$/i) || q.match(/\bfrom\s+([A-Za-z\s]+)$/i);
  const location = locMatch ? locMatch[1].trim().replace(/,$/, '') : '';
  if (location) q = q.replace(locMatch![0], '').trim();
  const compMatch = q.match(/\b(?:for|at|of)\s+([A-Za-z0-9\s&.,'"-]+?)(?:\s*$)/i);
  const company = compMatch ? compMatch[1].trim() : '';
  if (company) q = q.replace(compMatch![0], '').trim();
  const role = q.replace(/\b(find|get|search|who is|the|a|an|me)\b/gi, '').replace(/\s+/g, ' ').trim() || 'HR Manager';
  return { role, company, location };
}

// ─── Contact Extractors ──────────────────────────────────────────────────────

const EMAIL_RX = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const PHONE_RX = /(\+?[0-9][\d\s\-(). ]{6,14}[0-9])/g;
// Noise filters for emails
const EMAIL_BLACKLIST = ['example', 'noreply', 'no-reply', 'support@', 'info@', 'contact@', 'admin@', 'privacy@', 'legal@', '@sentry', '@google.com', '.png', '.jpg'];

function extractEmails(text: string): string[] {
  return [...new Set((text.match(EMAIL_RX) || [])
    .filter(e => !EMAIL_BLACKLIST.some(b => e.toLowerCase().includes(b)))
  )];
}

function extractPhones(text: string): string[] {
  return [...new Set((text.match(PHONE_RX) || [])
    .map(p => p.trim())
    .filter(p => p.replace(/\D/g, '').length >= 7 && p.replace(/\D/g, '').length <= 15)
  )];
}

function extractNames(text: string, company: string, role: string): string[] {
  const names: string[] = [];
  const roleWords = role.toLowerCase().split(/\s+/);
  const companyLower = company.toLowerCase();

  // Pattern 1: Name followed by role keyword on same or next line
  const roleKeywords = ['hr', 'human resources', 'talent', 'recruiter', 'people', 'chro', 'workforce', 'hiring manager'];
  for (const kw of roleKeywords) {
    const rx = new RegExp(`([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})(?:[^\\n]{0,60}\\n)?[^\\n]{0,20}${kw}`, 'gi');
    for (const m of text.matchAll(rx)) { if (m[1].length > 4 && m[1].length < 40) names.push(m[1]); }
    const rx2 = new RegExp(`${kw}[^\\n]{0,60}\\n([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})`, 'gi');
    for (const m of text.matchAll(rx2)) { if (m[1].length > 4 && m[1].length < 40) names.push(m[1]); }
  }

  // Pattern 2: "Name - HR Manager at Google" or "Name | HR" 
  const rx3 = /([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\s*[-–|·]\s*(?:HR|Human Resources|Talent|Recruiter|People|CHRO)/g;
  for (const m of text.matchAll(rx3)) names.push(m[1]);

  // Pattern 3: LinkedIn profile title format "Name\nJob Title\nLocation"
  const rx4 = /^([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\s*$/gm;
  for (const m of text.matchAll(rx4)) {
    const idx = text.indexOf(m[0]);
    const nextLines = text.slice(idx + m[0].length, idx + m[0].length + 200).toLowerCase();
    if (roleKeywords.some(k => nextLines.includes(k)) || nextLines.includes(companyLower)) {
      names.push(m[1]);
    }
  }

  // Deduplicate and filter out company name / generic words
  const GENERIC = ['Head', 'Manager', 'Director', 'Senior', 'Junior', 'About', 'Contact', 'India', 'Google', company];
  return [...new Set(names)].filter(n => !GENERIC.some(g => n === g));
}

function calcConfidence(name: string|null, email: string|null, phone: string|null, isProfile: boolean): 'high'|'medium'|'low' {
  let s = 0;
  if (isProfile) s += 3;
  if (name) s += 2;
  if (email) s += 3;
  if (phone) s += 2;
  return s >= 6 ? 'high' : s >= 3 ? 'medium' : 'low';
}

// Determine email pattern for a company from known samples
function guessEmails(name: string, domain: string): string[] {
  const parts = name.toLowerCase().split(/\s+/);
  if (parts.length < 2) return [];
  const [first, last] = parts;
  return [
    `${first}.${last}@${domain}`,
    `${first[0]}.${last}@${domain}`,
    `${first}${last}@${domain}`,
    `${first[0]}${last}@${domain}`,
    `${last}.${first}@${domain}`,
  ];
}

// ─── Route ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  let flushChain = Promise.resolve();
  const send = (event: string, data: object) => {
    flushChain = flushChain.then(async () => {
      await writer.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
    });
    return flushChain;
  };

  (async () => {
    try {
      const { query: rawQuery = '' } = await req.json();
      if (!rawQuery.trim()) { await send('error', { message: 'Query is required.' }); return; }

      const parsed = parseQuery(rawQuery);
      await send('parsed', { parsed });
      await send('log', { msg: `Parsed → Role: "${parsed.role}" | Company: "${parsed.company}" | Location: "${parsed.location}"`, phase: 0 });

      const { role, company, location } = parsed;
      const contacts: any[] = [];
      const seenUrls = new Set<string>();

      // ════════════════════════════════════════════════════════════════════
      // PHASE 1: Find company's official domain & scrape HR/team/contact pages
      // ════════════════════════════════════════════════════════════════════
      await send('phase', { n: 1, label: 'Company Website — Direct HR Contact Scrape' });
      await send('log', { msg: `[Phase 1] Finding official ${company} website and scraping team/contact pages...`, phase: 1 });

      let companyDomain = '';
      const domainSearch = await fcSearch(`"${company}" official website India contact HR -jobs -careers -vacancy -indeed -naukri -glassdoor -timesjobs`, 3);
      for (const r of domainSearch) {
        const url: string = r.url || '';
        try {
          const u = new URL(url);
          if (!u.hostname.includes('linkedin') && !u.hostname.includes('facebook') && !u.hostname.includes('google') && !u.hostname.includes('wikipedia') && !u.hostname.includes('indeed')) {
            companyDomain = u.hostname.replace('www.', '');
            break;
          }
        } catch { /* skip */ }
      }

      if (companyDomain) {
        await send('log', { msg: `[Phase 1] Domain found: ${companyDomain}. Scraping HR/team/contact pages...`, phase: 1 });
        const pagesToScrape = [
          `https://www.${companyDomain}/about/team`,
          `https://www.${companyDomain}/team`,
          `https://www.${companyDomain}/contact`,
          `https://www.${companyDomain}/about`,
          `https://www.${companyDomain}/leadership`,
          `https://www.${companyDomain}/people`,
          `https://${companyDomain}/contact`,
        ];
        for (const url of pagesToScrape) {
          if (seenUrls.has(url)) continue;
          seenUrls.add(url);
          const content = await fcScrape(url);
          if (content.length < 100) continue;
          const emails = extractEmails(content);
          const phones = extractPhones(content);
          const names = extractNames(content, company, role);
          if (names.length || emails.length || phones.length) {
            await send('log', { msg: `[Phase 1] ✓ Found contacts on ${url}: name=${names[0] || '—'} email=${emails[0] || '—'}`, phase: 1 });
            const c = {
              source: 'Company Website', url, phase: 1,
              name: names[0] || null, email: emails[0] || null, allEmails: emails,
              phone: phones[0] || null, headline: null, snippet: content.slice(0, 400),
              confidence: calcConfidence(names[0] || null, emails[0] || null, phones[0] || null, false),
            };
            contacts.push(c);
            await send('contact', { contact: c });
          }
        }
      } else {
        await send('log', { msg: `[Phase 1] Could not determine company domain. Skipping direct scrape.`, phase: 1 });
      }

      // ════════════════════════════════════════════════════════════════════
      // PHASE 2: LinkedIn — exact person profile search (NOT jobs)
      // ════════════════════════════════════════════════════════════════════
      await send('phase', { n: 2, label: 'LinkedIn — Exact Person Profile Search' });
      await send('log', { msg: `[Phase 2] Searching LinkedIn for exact ${role} profile at ${company} in ${location}...`, phase: 2 });

      const liQueries = [
        `site:linkedin.com/in "${company}" "${role}" "${location}" -intitle:job -intitle:hiring`,
        `site:linkedin.com/in "${company}" "Human Resources" "${location}" -jobs`,
        `site:linkedin.com/in "${company}" "CHRO" OR "Chief People" OR "VP HR" "${location}"`,
        `site:linkedin.com/in "${company}" "Talent Acquisition" "${location}" -apply`,
        `site:linkedin.com/in "HR" "${company}" "${location}"`,
      ];

      const liResults = (await Promise.all(liQueries.map(q => fcSearch(q, 3)))).flat();
      const liProfiles = liResults.filter(r => {
        const u: string = r.url || '';
        const t = (r.title || '').toLowerCase();
        return u.includes('linkedin.com/in/') && !seenUrls.has(u) &&
          !t.includes('job') && !t.includes('vacancy') && !t.includes('apply') && !t.includes('hiring');
      });

      await send('log', { msg: `[Phase 2] ${liProfiles.length} LinkedIn profile(s) found. Deep scraping...`, phase: 2 });

      for (const r of liProfiles.slice(0, 6)) {
        const url: string = r.url;
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);
        await send('log', { msg: `[Phase 2] Scraping: ${url}`, phase: 2 });
        const content = await fcScrape(url);
        const base = r.markdown || r.content || '';
        const text = content.length > base.length ? content : base;
        const emails = extractEmails(text);
        const phones = extractPhones(text);
        const names = extractNames(text, company, role);
        const headlineRx = /^.*(HR|CHRO|Human Resources|Talent|Recruiter|People Ops|Hiring Manager|Workforce|CHO).*/im;
        const headline = text.match(headlineRx)?.[0]?.trim() || r.title || null;
        const name = names[0] || null;
        const c = {
          source: 'LinkedIn', url, phase: 2,
          name, email: emails[0] || null, allEmails: emails,
          phone: phones[0] || null, headline,
          snippet: text.slice(0, 400),
          confidence: calcConfidence(name, emails[0] || null, phones[0] || null, true),
        };
        contacts.push(c);
        await send('contact', { contact: c });
        await send('log', { msg: `[Phase 2] ${name || 'Unknown'} | ${emails[0] || 'no email'} | ${phones[0] || 'no phone'} [${c.confidence}]`, phase: 2 });
      }

      // ════════════════════════════════════════════════════════════════════
      // PHASE 3: Press releases, interviews, speaking bio — person named + contact
      // ════════════════════════════════════════════════════════════════════
      await send('phase', { n: 3, label: 'Press & Media — Named HR Person Mentions' });
      await send('log', { msg: `[Phase 3] Searching press/media for named HR person at ${company} in ${location}...`, phase: 3 });

      const pressQueries = [
        `"${company}" "${role}" "${location}" name email -jobs -vacancy -career -apply`,
        `"${company}" "HR" "${location}" interview OR "speaks to" OR "appointed" OR "joins as"`,
        `"${company}" "${location}" HR director OR HR head appointed announced 2023 OR 2024 OR 2025`,
        `"${company}" India HR contact person "${location}" -jobs -jobdescription -recruiter-email`,
      ];

      const pressResults = (await Promise.all(pressQueries.map(q => fcSearch(q, 4)))).flat();
      const pressFiltered = pressResults.filter(r => {
        const u: string = r.url || '';
        const t = (r.title || '').toLowerCase();
        if (seenUrls.has(u)) return false;
        if (!u) return false;
        const isJobPage = ['/jobs', '/job/', '/careers', '/vacancy', '/apply', 'jobdescription', 'indeed.com', 'naukri.com/job', 'glassdoor.com/job', 'timesjobs', 'monster.com'].some(p => u.toLowerCase().includes(p));
        const isJobTitle = ['apply now', 'job opening', 'we are hiring', 'job description', 'vacancy', 'open position'].some(p => t.includes(p));
        return !isJobPage && !isJobTitle;
      });

      await send('log', { msg: `[Phase 3] ${pressFiltered.length} press/media pages to check (after filtering job pages)...`, phase: 3 });

      for (const r of pressFiltered.slice(0, 8)) {
        const url: string = r.url;
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);
        const content = r.markdown || r.content || '';
        const emails = extractEmails(content);
        const phones = extractPhones(content);
        const names = extractNames(content, company, role);
        if (!names.length && !emails.length && !phones.length) continue;
        const c = {
          source: 'Press/Media', url, phase: 3,
          name: names[0] || null, email: emails[0] || null, allEmails: emails,
          phone: phones[0] || null, headline: r.title || null,
          snippet: content.slice(0, 400),
          confidence: calcConfidence(names[0] || null, emails[0] || null, phones[0] || null, false),
        };
        contacts.push(c);
        await send('contact', { contact: c });
        await send('log', { msg: `[Phase 3] ${names[0] || 'Unknown'} | ${emails[0] || 'no email'} via press page`, phase: 3 });
      }

      // ════════════════════════════════════════════════════════════════════
      // PHASE 4: Indian professional directories — Naukri recruiter profiles
      // ════════════════════════════════════════════════════════════════════
      await send('phase', { n: 4, label: 'Indian Directories — Naukri, JustDial, AmbitionBox' });
      await send('log', { msg: `[Phase 4] Searching Indian professional directories for ${company} HR in ${location}...`, phase: 4 });

      const inQueries = [
        `site:naukri.com/code360/profile "${company}" "${role}" "${location}"`,
        `site:ambitionbox.com "${company}" HR contact "${location}"`,
        `site:justdial.com "${company}" "${location}" HR`,
        `"${company}" HR recruiter "${location}" email contact naukri.com -job-description -apply`,
        `"${company}" "HR team" OR "HR department" email phone "${location}" contact us`,
      ];

      const inResults = (await Promise.all(inQueries.map(q => fcSearch(q, 3)))).flat();
      const inFiltered = inResults.filter(r => {
        const u = r.url || '';
        return !seenUrls.has(u) && u && !['job-listing', 'apply', '/jobs/', 'job-description'].some(p => u.includes(p));
      });

      for (const r of inFiltered.slice(0, 6)) {
        const url: string = r.url;
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);
        const content = r.markdown || r.content || '';
        const emails = extractEmails(content);
        const phones = extractPhones(content);
        const names = extractNames(content, company, role);
        if (!names.length && !emails.length && !phones.length) continue;
        const src = url.includes('naukri') ? 'Naukri' : url.includes('justdial') ? 'JustDial' : url.includes('ambition') ? 'AmbitionBox' : 'India Directory';
        const c = {
          source: src, url, phase: 4,
          name: names[0] || null, email: emails[0] || null, allEmails: emails,
          phone: phones[0] || null, headline: r.title || null,
          snippet: content.slice(0, 400),
          confidence: calcConfidence(names[0] || null, emails[0] || null, phones[0] || null, false),
        };
        contacts.push(c);
        await send('contact', { contact: c });
        await send('log', { msg: `[Phase 4] ${names[0] || 'Unknown'} | ${emails[0] || 'no email'} from ${src}`, phase: 4 });
      }

      // ════════════════════════════════════════════════════════════════════
      // PHASE 5: Email synthesis — if we found a name but no email
      // ════════════════════════════════════════════════════════════════════
      await send('phase', { n: 5, label: 'Email Synthesis — Pattern Discovery + Guessing' });
      const namedContacts = contacts.filter(c => c.name && !c.email);

      if (namedContacts.length > 0 && companyDomain) {
        await send('log', { msg: `[Phase 5] Found ${namedContacts.length} name(s) without email. Discovering email pattern for ${companyDomain}...`, phase: 5 });

        // Find known emails from the domain to discover pattern
        const patternSearch = await fcSearch(`"@${companyDomain}" email contact -noreply -support -info -privacy`, 5);
        const knownEmails: string[] = [];
        for (const r of patternSearch) {
          const content = r.markdown || r.content || '';
          knownEmails.push(...extractEmails(content).filter(e => e.endsWith(`@${companyDomain}`)));
        }

        let pattern = 'firstname.lastname'; // default
        if (knownEmails.length > 0) {
          const sample = knownEmails[0].split('@')[0];
          if (/^[a-z]\.[a-z]+$/.test(sample)) pattern = 'f.lastname';
          else if (/^[a-z]+\.[a-z]+$/.test(sample)) pattern = 'firstname.lastname';
          else if (/^[a-z]+$/.test(sample)) pattern = 'firstnamelastname';
          await send('log', { msg: `[Phase 5] Email pattern detected: ${pattern} (sample: ${knownEmails[0]})`, phase: 5 });
        } else {
          await send('log', { msg: `[Phase 5] No pattern sample found. Using default: firstname.lastname`, phase: 5 });
        }

        for (const c of namedContacts) {
          const guessed = guessEmails(c.name, companyDomain);
          if (guessed.length > 0) {
            c.email = guessed[0];
            c.allEmails = guessed;
            c.synthesized = true;
            c.confidence = calcConfidence(c.name, c.email, c.phone, c.source === 'LinkedIn');
            await send('contact', { contact: c });
            await send('log', { msg: `[Phase 5] Synthesized emails for ${c.name}: ${guessed.join(', ')}`, phase: 5 });
          }
        }
      } else if (!companyDomain) {
        await send('log', { msg: '[Phase 5] No company domain available — skipping synthesis.', phase: 5 });
      } else {
        await send('log', { msg: '[Phase 5] All found contacts already have emails.', phase: 5 });
      }

      // ─── Final summary ────────────────────────────────────────────────
      const highCount = contacts.filter(c => c.confidence === 'high').length;
      const withEmail = contacts.filter(c => c.email).length;
      await send('log', {
        msg: `Done. ${contacts.length} result(s) | ${highCount} high confidence | ${withEmail} with email`,
        phase: 5
      });
      await send('done', { total: contacts.length });

    } catch (err: any) {
      await send('error', { message: err.message || 'Unknown error' });
    } finally {
      await flushChain;
      await writer.close();
    }
  })();

  return new Response(stream.readable, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
