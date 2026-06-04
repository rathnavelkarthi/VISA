export function getLevenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= a.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= b.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,      // deletion
          matrix[i][j - 1] + 1,      // insertion
          matrix[i - 1][j - 1] + 1   // substitution
        );
      }
    }
  }

  return matrix[a.length][b.length];
}

export function getNameSimilarity(name1: string, name2: string): number {
  const n1 = name1.trim().toLowerCase().replace(/\s+/g, ' ');
  const n2 = name2.trim().toLowerCase().replace(/\s+/g, ' ');
  
  if (n1 === n2) return 100;
  
  const maxLen = Math.max(n1.length, n2.length);
  if (maxLen === 0) return 100;
  
  const dist = getLevenshteinDistance(n1, n2);
  return Math.round(((maxLen - dist) / maxLen) * 100);
}

export function isStatementStale(statementDateStr: string): boolean {
  if (!statementDateStr) return false;
  const statementDate = new Date(statementDateStr);
  const today = new Date();
  
  const diffTime = Math.abs(today.getTime() - statementDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 30;
}

export function isPassportExpiringSoon(expiryDateStr: string, travelDateStr: string): boolean {
  if (!expiryDateStr || !travelDateStr) return false;
  const expiryDate = new Date(expiryDateStr);
  const travelDate = new Date(travelDateStr);
  
  const diffTime = expiryDate.getTime() - travelDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  // 6 months is roughly 180 days
  return diffDays < 180;
}

export function isPassportExpired(expiryDateStr: string): boolean {
  if (!expiryDateStr) return false;
  const expiryDate = new Date(expiryDateStr);
  const today = new Date();
  
  return expiryDate.getTime() < today.getTime();
}

export function hasLargeDepositSpike(deposits: number[], averageBalance: number): boolean {
  if (averageBalance <= 0) return false;
  return deposits.some(d => d > (averageBalance * 2));
}

export interface EligibilityResult {
  probability: number;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
}

export function calculateVisaEligibility(profile: {
  age?: number;
  marital_status?: 'Single' | 'Married' | 'Divorced' | 'Widowed';
  occupation?: 'Salaried' | 'Self-Employed' | 'Student' | 'Unemployed' | 'Retired';
  monthly_income?: number;
  travel_history_count?: 'None' | '1-2 Countries' | '3+ Countries';
}, targetCountry: string): EligibilityResult {
  const age = profile.age || 30;
  const marital = profile.marital_status || 'Single';
  const occupation = profile.occupation || 'Salaried';
  const income = profile.monthly_income || 50000;
  const travel = profile.travel_history_count || 'None';

  let score = 0;

  // 1. Age Factor (max 25)
  if (age >= 26 && age <= 45) score += 25;
  else if (age >= 46 && age <= 60) score += 20;
  else score += 15;

  // 2. Marital Status (max 20)
  if (marital === 'Married') score += 20;
  else if (marital === 'Single') score += 10;
  else score += 15;

  // 3. Occupation Stability (max 25)
  if (occupation === 'Salaried') score += 25;
  else if (occupation === 'Self-Employed') score += 20;
  else if (occupation === 'Retired') score += 15;
  else if (occupation === 'Student') score += 10;
  else score += 5;

  // 4. Income Bracket (max 30)
  if (income >= 150000) score += 30;
  else if (income >= 75000) score += 25;
  else if (income >= 40000) score += 15;
  else score += 5;

  // 5. Travel History (max 30)
  if (travel === '3+ Countries') score += 30;
  else if (travel === '1-2 Countries') score += 20;
  else score += 5;

  // Normalize score out of 130 to percentage
  let pct = Math.round((score / 130) * 100);

  // Apply target country modifier
  const country = targetCountry.toLowerCase();
  let modifier = 1.0;
  if (country.includes('uae') || country.includes('united arab emirates')) modifier = 1.25;
  else if (country.includes('thailand') || country.includes('malaysia') || country.includes('vietnam') || country.includes('indonesia')) modifier = 1.20;
  else if (country.includes('singapore')) modifier = 1.10;
  else if (country.includes('japan')) modifier = 1.02;
  else if (country.includes('australia')) modifier = 0.92;
  else if (country.includes('uk') || country.includes('united kingdom')) modifier = 0.90;
  else if (country.includes('canada')) modifier = 0.88;
  else if (country.includes('us') || country.includes('united states')) modifier = 0.82;
  else if (country.includes('germany') || country.includes('france') || country.includes('italy') || country.includes('spain') || country.includes('schengen')) modifier = 0.91;

  pct = Math.round(pct * modifier);
  if (pct > 99) pct = 99;
  if (pct < 10) pct = 10;

  // Determine Strengths
  const strengths: string[] = [];
  if (income >= 75000) strengths.push('Healthy monthly income and financial backing.');
  if (occupation === 'Salaried' || occupation === 'Self-Employed') strengths.push('Stable professional employment ties.');
  if (travel !== 'None') strengths.push('Proven record of international compliance.');
  if (marital === 'Married') strengths.push('Solid domestic ties (spouse details logged).');
  if (age >= 26 && age <= 60) strengths.push('Favorable age profile for visa application.');

  if (strengths.length === 0) strengths.push('Valid passport identity profile.');

  // Determine Weaknesses
  const weaknesses: string[] = [];
  if (travel === 'None') weaknesses.push('Zero international travel history (Fresh passport).');
  if (income < 40000) weaknesses.push('Modest financial standing relative to travel costs.');
  if (marital === 'Single') weaknesses.push('Limited domestic binding ties in home country.');
  if (occupation === 'Unemployed') weaknesses.push('Lack of active employment ties.');
  if (age < 23) weaknesses.push('Young applicant profile requires additional proof of return.');

  if (weaknesses.length === 0) weaknesses.push('No critical vulnerabilities detected.');

  // Determine Recommendation
  let recommendation = 'Proceed with checklist submission. Ensure hotel and flights match itinerary.';
  if (travel === 'None') {
    recommendation = 'Build travel history by visiting easier visa-on-arrival countries like Thailand or Singapore first.';
  } else if (income < 40000) {
    recommendation = 'Add a co-sponsor (e.g. parents) with healthy statements, or supply property valuation papers.';
  } else if (occupation === 'Unemployed') {
    recommendation = 'Secure a formal sponsorship or supply business registry records if working as freelancer.';
  } else if (marital === 'Single' && country.includes('australia')) {
    recommendation = 'Include an official Leave Approval Letter and detailed day-by-day travel plan to verify home ties.';
  } else if (marital === 'Single' && (country.includes('us') || country.includes('united states'))) {
    recommendation = 'Ensure DS-160 states strong ties. Add a cover letter explaining current local job seniority.';
  }

  return {
    probability: pct,
    strengths,
    weaknesses,
    recommendation
  };
}

export function recommendCountries(profile: {
  age?: number;
  marital_status?: 'Single' | 'Married' | 'Divorced' | 'Widowed';
  occupation?: 'Salaried' | 'Self-Employed' | 'Student' | 'Unemployed' | 'Retired';
  monthly_income?: number;
  travel_history_count?: 'None' | '1-2 Countries' | '3+ Countries';
}): Array<{ country: string; score: number; difficulty: 'Easy' | 'Medium' | 'Hard' }> {
  const destinations = [
    { name: 'United Arab Emirates', base: 'UAE' },
    { name: 'Thailand', base: 'Southeast Asia' },
    { name: 'Singapore', base: 'Singapore' },
    { name: 'Japan', base: 'Japan' },
    { name: 'Australia', base: 'Australia' },
    { name: 'Schengen Group (Germany)', base: 'Schengen' },
    { name: 'United Kingdom', base: 'UK' },
    { name: 'United States', base: 'US' }
  ];

  return destinations.map(dest => {
    const res = calculateVisaEligibility(profile, dest.name);
    let difficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium';
    if (res.probability >= 85) difficulty = 'Easy';
    else if (res.probability < 65) difficulty = 'Hard';

    return {
      country: dest.name,
      score: res.probability,
      difficulty
    };
  }).sort((a, b) => b.score - a.score);
}
