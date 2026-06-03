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
