import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import { generateSupplierPoPdf } from '@/lib/po-pdf';
import { computeOptimization } from '@/lib/simplex';
import { appendAuditLog, getWorkspaceStore } from '@/lib/store';

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const supplier =
      typeof body?.supplier === 'string' ? body.supplier.trim() : '';

    if (!supplier) {
      return NextResponse.json(
        { error: 'সাপ্লায়ারের নাম নির্ধারণ করা হয়নি।' },
        { status: 400 }
      );
    }

    const store = getWorkspaceStore();
    const execResult = computeOptimization(store.rows, store.constraints);
    if (!execResult.feasible) {
      return NextResponse.json(
        { error: 'বর্তমান অপ্টিমাইজেশন ফলাফল বৈধ নয়।' },
        { status: 400 }
      );
    }

    const supplierRows = execResult.rows.filter(
      (r) => r.Supplier === supplier && r.Optimal_Order > 0
    );

    if (supplierRows.length === 0) {
      return NextResponse.json(
        { error: `${supplier}-এর জন্য কোনো অনুমোদিত অর্ডার নেই।` },
        { status: 404 }
      );
    }

    const pdfBytes = await generateSupplierPoPdf(supplier, supplierRows, user);
    const safeFileName = `PO_${supplier.replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`;

    const supUnits = supplierRows.reduce((s, r) => s + r.Optimal_Order, 0);
    const supCost = supplierRows.reduce((s, r) => s + r.Total_Cost, 0);
    appendAuditLog(
      user,
      `Generated PO PDF for ${supplier} (${supUnits} units, Cost: ৳${supCost.toLocaleString('en-US')})`,
      `Generated Dispatch PDF for ${supplier} (${supUnits} units)`
    );

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'PO PDF তৈরি করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
