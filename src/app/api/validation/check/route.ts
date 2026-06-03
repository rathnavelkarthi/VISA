import { NextRequest, NextResponse } from 'next/server';
import { getNameSimilarity, isStatementStale, isPassportExpiringSoon, isPassportExpired } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { caseId, applicantName, passportNumber, passportExpiry, bankHolder, bankDate, bankAverage, bankClosing, travelDate } = body;

    const warnings: string[] = [];

    // Check 1: Passport Expiration
    if (passportExpiry) {
      if (isPassportExpired(passportExpiry)) {
        warnings.push('CRITICAL: Passport is expired.');
      } else if (travelDate && isPassportExpiringSoon(passportExpiry, travelDate)) {
        warnings.push('WARNING: Passport expires within 6 months of expected travel date.');
      }
    } else {
      warnings.push('INFO: Passport details missing.');
    }

    // Check 2: Name Matching Mismatches
    if (applicantName) {
      if (bankHolder) {
        const bankSim = getNameSimilarity(applicantName, bankHolder);
        if (bankSim < 85) {
          warnings.push(`WARNING: Name mismatch on Bank Statement (${bankSim}% match). Passport: "${applicantName}", Statement: "${bankHolder}"`);
        }
      }
    }

    // Check 3: Statement Age
    if (bankDate && isStatementStale(bankDate)) {
      warnings.push('WARNING: Bank statement is older than 30 days.');
    }

    // Check 4: Unexplained Large Deposits
    if (bankAverage && bankClosing) {
      const avg = parseFloat(bankAverage);
      const cls = parseFloat(bankClosing);
      if (cls > avg * 2) {
        warnings.push('WARNING: Closing balance is double the average balance. Possible unexplained deposits.');
      }
    }

    // Calculate overall risk score
    let riskScore = 'Low';
    let riskLevelClass = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    
    const hasCritical = warnings.some(w => w.startsWith('CRITICAL'));
    const hasWarningsCount = warnings.filter(w => w.startsWith('WARNING')).length;

    if (hasCritical) {
      riskScore = 'Critical';
      riskLevelClass = 'text-rose-500 bg-rose-500/10 border-rose-500/20 animate-pulse';
    } else if (hasWarningsCount >= 2) {
      riskScore = 'High';
      riskLevelClass = 'text-rose-450 bg-rose-500/10 border-rose-500/20';
    } else if (hasWarningsCount > 0) {
      riskScore = 'Medium';
      riskLevelClass = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    }

    return NextResponse.json({
      success: true,
      caseId,
      warnings,
      riskScore,
      riskLevelClass,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
