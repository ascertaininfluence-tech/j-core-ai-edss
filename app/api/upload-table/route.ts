import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { verifySessionToken } from '@/lib/auth';
import { REQUIRED_COLUMNS } from '@/lib/default-data';
import {
  computeOptimization,
  computeScenarioMatrix,
  sanitizeForOperations,
} from '@/lib/simplex';
import { appendAuditLog, getWorkspaceStore } from '@/lib/store';
import type { SupplyRow } from '@/lib/types';

const MAX_TABLE_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'কোনো CSV বা Excel ফাইল পাওয়া যায়নি।' },
        { status: 400 }
      );
    }

    if (file.size > MAX_TABLE_BYTES) {
      return NextResponse.json(
        { error: 'ফাইলের আকার ৫ MB-এর বেশি হতে পারবে না।' },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    if (
      !fileName.endsWith('.csv') &&
      !fileName.endsWith('.xlsx') &&
      !fileName.endsWith('.xls')
    ) {
      return NextResponse.json(
        { error: 'শুধুমাত্র .csv, .xlsx বা .xls ফাইল সমর্থিত।' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json(
        { error: 'ফাইলে কোনো ডাটা শিট পাওয়া যায়নি।' },
        { status: 400 }
      );
    }

    const sheet = workbook.Sheets[firstSheetName];
    const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });

    if (records.length === 0) {
      return NextResponse.json(
        { error: 'আপলোড করা ফাইলে কোনো সারি নেই।' },
        { status: 400 }
      );
    }

    const normalizeKey = (k: string) =>
      k
        .replace(/^\uFEFF/, '')
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_');

    const rawHeaders = Object.keys(records[0]);
    const headerLookup = new Map<string, string>();
    for (const h of rawHeaders) {
      headerLookup.set(normalizeKey(h), h);
    }

    const colMap: Record<(typeof REQUIRED_COLUMNS)[number], string> = {} as Record<
      (typeof REQUIRED_COLUMNS)[number],
      string
    >;
    const missingCols: string[] = [];

    for (const reqCol of REQUIRED_COLUMNS) {
      const matched = headerLookup.get(normalizeKey(reqCol));
      if (!matched) {
        missingCols.push(reqCol);
      } else {
        colMap[reqCol] = matched;
      }
    }

    if (missingCols.length > 0) {
      return NextResponse.json(
        {
          error: `ফাইলে অবশ্যই এই কলামগুলো থাকতে হবে: ${REQUIRED_COLUMNS.join(', ')} (অনুপস্থিত: ${missingCols.join(', ')})`,
        },
        { status: 400 }
      );
    }

    const parsedRows: SupplyRow[] = [];
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      const product = String(rec[colMap.Product] ?? '').trim();
      const supplier = String(rec[colMap.Supplier] ?? '').trim();
      if (!product || !supplier) continue;

      const unitCost = Number(rec[colMap.Unit_Cost]);
      const sellingPrice = Number(rec[colMap.Selling_Price]);
      const leadTime = Number(rec[colMap.Lead_Time_Days]);
      const maxSupply = Number(rec[colMap.Max_Supply]);
      const forecastDemand = Number(rec[colMap.Forecast_Demand]);

      if (
        [unitCost, sellingPrice, leadTime, maxSupply, forecastDemand].some(
          (v) => !Number.isFinite(v) || v < 0
        )
      ) {
        return NextResponse.json(
          {
            error: `সারি ${i + 2}-এ সংখ্যাসূচক মান সঠিক নয় (ঋণাত্মক বা অকার্যকর সংখ্যা)।`,
          },
          { status: 400 }
        );
      }

      parsedRows.push({
        id: `upload-${Date.now()}-${i}`,
        Product: product,
        Supplier: supplier,
        Unit_Cost: unitCost,
        Selling_Price: sellingPrice,
        Lead_Time_Days: leadTime,
        Max_Supply: maxSupply,
        Forecast_Demand: forecastDemand,
      });
    }

    if (parsedRows.length === 0) {
      return NextResponse.json(
        { error: 'বৈধ প্রোডাক্ট ও সাপ্লায়ার সারি পাওয়া যায়নি।' },
        { status: 400 }
      );
    }

    const store = getWorkspaceStore();
    store.rows = parsedRows;

    const execResult = computeOptimization(store.rows, store.constraints);
    appendAuditLog(
      user,
      `Uploaded procurement table: ${file.name} (${parsedRows.length} rows)`,
      `Uploaded procurement table: ${file.name} (${parsedRows.length} rows)`
    );

    if (user.role === 'EXECUTIVE') {
      return NextResponse.json({
        fileName: file.name,
        rows: store.rows,
        optimization: execResult,
        scenarios: {
          restricted: false,
          scenarios: computeScenarioMatrix(store.rows, store.constraints),
        },
      });
    }

    return NextResponse.json({
      fileName: file.name,
      rows: store.rows.map((r) => ({
        id: r.id,
        Product: r.Product,
        Supplier: r.Supplier,
        Lead_Time_Days: r.Lead_Time_Days,
        Max_Supply: r.Max_Supply,
        Forecast_Demand: r.Forecast_Demand,
      })),
      optimization: sanitizeForOperations(execResult),
      scenarios: { restricted: true },
    });
  } catch {
    return NextResponse.json(
      { error: 'CSV/Excel ফাইল পড়তে সমস্যা হয়েছে। কলাম ফরম্যাট যাচাই করুন।' },
      { status: 400 }
    );
  }
}
