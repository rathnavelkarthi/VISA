/**
 * Pure data + helpers for visa group templates and checklist generation.
 * No DB access — safe to import from both server and client modules.
 */

export interface VisaGroupTemplate {
  groupName: string;
  defaultVisaType: string;
  countries: string[];
  documents: string[];
  mostImportantDocuments: string[];
}

export const visaGroupTemplates: VisaGroupTemplate[] = [
  {
    groupName: 'Schengen Tourist Visa',
    defaultVisaType: 'Tourist',
    countries: ['Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Switzerland', 'Belgium', 'Austria'],
    documents: [
      'Passport', 'Passport bio-data page copy', 'Recent passport-size photographs', 'Visa application form',
      'Cover letter explaining purpose of visit', 'Travel itinerary', 'Confirmed hotel bookings',
      'Flight reservation', 'Travel insurance', 'Bank statements', 'Income Tax Returns',
      'Salary slips', 'Employment letter', 'Leave approval letter', 'Business registration documents',
      'Property documents', 'Marriage certificate', 'Invitation letter', 'Sponsor documents'
    ],
    mostImportantDocuments: [
      'Passport', 'Travel insurance', 'Bank statements', 'Income Tax Returns',
      'Employment letter', 'Leave approval letter', 'Confirmed hotel bookings', 'Travel itinerary'
    ]
  },
  {
    groupName: 'United States Tourist Visa (B1/B2)',
    defaultVisaType: 'Tourist',
    countries: ['United States'],
    documents: [
      'Passport', 'Old passports', 'Digital photograph', 'DS-160 confirmation page',
      'Visa appointment confirmation', 'Bank statements', 'Income Tax Returns', 'Salary slips',
      'Employment letter', 'Leave approval letter', 'Business registration documents',
      'Property documents', 'Travel itinerary', 'Invitation letter', 'Sponsor documents',
      'Marriage certificate', 'Family documents'
    ],
    mostImportantDocuments: [
      'Passport', 'DS-160 confirmation page', 'Bank statements', 'Employment letter',
      'Travel itinerary', 'Property documents'
    ]
  },
  {
    groupName: 'Canada Tourist Visa (TRV)',
    defaultVisaType: 'Tourist',
    countries: ['Canada'],
    documents: [
      'Passport', 'Passport photographs', 'Visitor visa application form', 'Travel itinerary',
      'Hotel bookings', 'Flight reservation', 'Bank statements', 'Income Tax Returns',
      'Salary slips', 'Employment letter', 'Leave approval letter', 'Property documents',
      'Invitation letter', 'Sponsor documents', 'Marriage certificate', 'Purpose of travel letter'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Employment letter', 'Travel itinerary', 'Purpose of travel letter'
    ]
  },
  {
    groupName: 'United Kingdom Standard Visitor Visa',
    defaultVisaType: 'Visitor',
    countries: ['United Kingdom'],
    documents: [
      'Passport', 'Visa application form', 'Passport photograph', 'Bank statements',
      'Income Tax Returns', 'Salary slips', 'Employment letter', 'Leave approval letter',
      'Business documents', 'Hotel booking', 'Flight itinerary', 'Travel plan',
      'Property documents', 'Invitation letter', 'Sponsor documents', 'Marriage certificate'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Employment letter', 'Travel plan', 'Property documents'
    ]
  },
  {
    groupName: 'Australia Tourist Visa (Subclass 600)',
    defaultVisaType: 'Tourist',
    countries: ['Australia'],
    documents: [
      'Passport', 'Passport-size photograph', 'ImmiAccount application', 'Bank statements',
      'Income Tax Returns', 'Salary slips', 'Employment letter', 'Leave approval letter',
      'Travel itinerary', 'Hotel bookings', 'Flight reservation', 'Cover letter',
      'Property documents', 'Family documents', 'Invitation letter', 'Sponsor documents',
      'Marriage certificate', 'Birth certificate (for minors)'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Employment letter', 'Leave approval letter',
      'Travel itinerary', 'Property documents'
    ]
  },
  {
    groupName: 'New Zealand Visitor Visa',
    defaultVisaType: 'Visitor',
    countries: ['New Zealand'],
    documents: [
      'Passport', 'Photograph', 'Visa application', 'Bank statements', 'Income proof',
      'Employment letter', 'Leave approval letter', 'Travel itinerary', 'Hotel bookings',
      'Flight reservation', 'Cover letter', 'Property documents', 'Invitation letter',
      'Sponsor documents'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Employment letter', 'Travel itinerary', 'Property documents'
    ]
  },
  {
    groupName: 'Japan Tourist Visa',
    defaultVisaType: 'Tourist',
    countries: ['Japan'],
    documents: [
      'Passport', 'Photograph', 'Visa application form', 'Cover letter',
      'Day-by-day travel itinerary', 'Hotel bookings', 'Flight reservation', 'Bank statements',
      'Income Tax Returns', 'Salary slips', 'Employment certificate', 'Leave approval letter',
      'Marriage certificate', 'Invitation letter'
    ],
    mostImportantDocuments: [
      'Passport', 'Day-by-day travel itinerary', 'Bank statements', 'Employment certificate', 'Hotel bookings'
    ]
  },
  {
    groupName: 'South Korea Tourist Visa',
    defaultVisaType: 'Tourist',
    countries: ['South Korea'],
    documents: [
      'Passport', 'Photograph', 'Visa application form', 'Cover letter', 'Bank statements',
      'Income Tax Returns', 'Salary slips', 'Employment letter', 'Leave approval letter',
      'Travel itinerary', 'Hotel booking', 'Flight reservation', 'Property documents',
      'Invitation letter'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Income Tax Returns', 'Employment letter', 'Travel itinerary'
    ]
  },
  {
    groupName: 'China Tourist Visa (L Visa)',
    defaultVisaType: 'Tourist',
    countries: ['China'],
    documents: [
      'Passport', 'Photograph', 'Visa application form', 'Travel itinerary', 'Hotel bookings',
      'Flight reservation', 'Bank statements', 'Employment proof', 'Invitation letter',
      'Previous Chinese visa copies'
    ],
    mostImportantDocuments: [
      'Passport', 'Visa application form', 'Hotel bookings', 'Flight reservation', 'Travel itinerary'
    ]
  },
  {
    groupName: 'UAE Tourist Visa',
    defaultVisaType: 'Tourist',
    countries: ['United Arab Emirates'],
    documents: [
      'Passport', 'Passport-size photograph', 'Return flight ticket', 'Hotel booking',
      'Travel insurance', 'Bank statements', 'Sponsor documents'
    ],
    mostImportantDocuments: [
      'Passport', 'Passport-size photograph', 'Hotel booking', 'Return flight ticket'
    ]
  },
  {
    groupName: 'Singapore Tourist Visa',
    defaultVisaType: 'Tourist',
    countries: ['Singapore'],
    documents: [
      'Passport', 'Photograph', 'Visa application form', 'Cover letter', 'Bank statements',
      'Employment proof', 'Travel itinerary', 'Hotel booking', 'Flight reservation',
      'Invitation letter'
    ],
    mostImportantDocuments: [
      'Passport', 'Bank statements', 'Employment proof', 'Travel itinerary'
    ]
  },
  {
    groupName: 'Southeast Asia Tourist Visa Group',
    defaultVisaType: 'Tourist',
    countries: ['Thailand', 'Malaysia', 'Vietnam', 'Indonesia', 'Cambodia', 'Laos'],
    documents: [
      'Passport', 'Photograph', 'Visa application form', 'Hotel booking', 'Return flight ticket',
      'Bank statement', 'Travel itinerary'
    ],
    mostImportantDocuments: [
      'Passport', 'Hotel booking', 'Return flight ticket', 'Bank statement'
    ]
  }
];

export interface CountryDocsResult {
  groupName: string;
  defaultVisaType: string;
  documents: string[];
  mostImportant: string[];
}

export function getDocumentsForCountryPure(country: string): CountryDocsResult {
  const group = visaGroupTemplates.find(g => g.countries.includes(country));
  if (group) {
    return {
      groupName: group.groupName,
      defaultVisaType: group.defaultVisaType,
      documents: group.documents,
      mostImportant: group.mostImportantDocuments
    };
  }
  return {
    groupName: 'General Visa',
    defaultVisaType: 'Tourist',
    documents: ['Passport', 'Travel Itinerary', 'Financial Proof'],
    mostImportant: ['Passport', 'Financial Proof']
  };
}

export interface ChecklistDetail {
  document_name: string;
  mandatory: 'Yes' | 'No';
  conditional_requirement: string;
  template_available: 'Yes' | 'No';
  document_format: string;
  verification_required: 'Yes' | 'No';
  validity_period: string;
  embassy_notes: string;
}

export function getChecklistDetailsPure(country: string, visaType: string): ChecklistDetail[] {
  const group = visaGroupTemplates.find(g => g.countries.includes(country)) || visaGroupTemplates[0];
  const docs = [...group.documents];

  if (visaType === 'Business') {
    if (!docs.includes('Business Cover Letter')) docs.push('Business Cover Letter');
    if (!docs.includes('Invitation Letter from Host Company')) docs.push('Invitation Letter from Host Company');
    if (!docs.includes('Company Trade License')) docs.push('Company Trade License');
    if (!docs.includes('Company Tax Returns / Financials')) docs.push('Company Tax Returns / Financials');
  } else if (visaType === 'Sponsored') {
    if (!docs.includes('Sponsorship Letter')) docs.push('Sponsorship Letter');
    if (!docs.includes('Sponsor Identity & Visa proof')) docs.push('Sponsor Identity & Visa proof');
    if (!docs.includes('Sponsor Bank Statements (6 months)')) docs.push('Sponsor Bank Statements (6 months)');
    if (!docs.includes('Sponsor Proof of Accommodation')) docs.push('Sponsor Proof of Accommodation');
  }

  return docs.map(docName => {
    const isCritical = group.mostImportantDocuments.includes(docName) ||
                      docName.includes('Sponsor') ||
                      docName.includes('Business') ||
                      docName.includes('Invitation');

    let mandatory: 'Yes' | 'No' = isCritical ? 'Yes' : 'No';
    let conditionalRequirement = '';
    let templateAvailable: 'Yes' | 'No' = 'No';
    let documentFormat = 'PDF';
    let verificationRequired: 'Yes' | 'No' = isCritical ? 'Yes' : 'No';
    let validityPeriod = 'Within 6 months';
    let embassyNotes = 'Upload clean, readable scanned copy.';

    if (docName === 'Passport') {
      mandatory = 'Yes';
      verificationRequired = 'Yes';
      validityPeriod = 'Minimum 6 months validity from travel date';
      embassyNotes = 'Scan bio-data pages. Must have at least 2 blank pages.';
    } else if (docName === 'Bank statements' || docName === 'Bank Statement' || docName === 'Bank Statement (6 months)' || docName === 'Bank statements (last 6 months)') {
      mandatory = 'Yes';
      verificationRequired = 'Yes';
      validityPeriod = 'Last 6 months';
      embassyNotes = 'Must be bank certified with official seal and signature.';
    } else if (docName.toLowerCase().includes('photograph') || docName.toLowerCase().includes('photo')) {
      documentFormat = 'JPEG';
      validityPeriod = 'Within 6 months';
      embassyNotes = 'White background, standard visa specifications, no eyeglasses.';
    } else if (docName.includes('Sponsor')) {
      conditionalRequirement = 'Mandatory if visa is sponsored by relative/entity.';
      embassyNotes = 'Proof of sponsor financial capability and accommodation.';
    } else if (docName.includes('Business') || docName.includes('Invitation')) {
      conditionalRequirement = 'Mandatory for business visa category.';
      embassyNotes = 'On corporate letterhead detailing travel purpose, host contact, and expense coverage.';
    } else if (docName === 'Income Tax Returns' || docName === 'ITR' || docName === 'Income Tax Returns (last 2-3 years)') {
      mandatory = 'Yes';
      validityPeriod = 'Last 2-3 years';
      embassyNotes = 'Form 16 / ITR-V acknowledgement forms.';
    }

    return {
      document_name: docName,
      mandatory,
      conditional_requirement: conditionalRequirement,
      template_available: templateAvailable,
      document_format: documentFormat,
      verification_required: verificationRequired,
      validity_period: validityPeriod,
      embassy_notes: embassyNotes
    };
  });
}
