import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import { computeOptimization } from '@/lib/simplex';
import {
  appendAuditLog,
  getAuditLogsForRole,
  getWorkspaceStore,
} from '@/lib/store';

export async function GET(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  return NextResponse.json({
    auditLogs: getAuditLogsForRole(user.role),
  });
}

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  const store = getWorkspaceStore();
  const execResult = computeOptimization(store.rows, store.constraints);

  if (!execResult.feasible) {
    return NextResponse.json(
      { error: 'বর্তমান অপ্টিমাইজেশন ফলাফল বৈধ না হওয়ায় অনুমোদন করা যাচ্ছে না।' },
      { status: 400 }
    );
  }

  const units = execResult.metrics.totalUnits.toLocaleString('en-US');
  const spent = execResult.metrics.totalSpent.toLocaleString('en-US', {
    maximumFractionDigits: 0,
  });

  appendAuditLog(
    user,
    `Approved Order Plan (Total: ${units} units, Cost: ৳${spent})`,
    `Approved Order Plan (Total: ${units} units)`
  );

  return NextResponse.json({
    ok: true,
    auditLogs: getAuditLogsForRole(user.role),
  });
}
