import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import {
  computeOptimization,
  computeScenarioMatrix,
  sanitizeForOperations,
} from '@/lib/simplex';
import { getWorkspaceStore } from '@/lib/store';
import type { OperationsRow, SupplyRow } from '@/lib/types';

function toNonNegNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const store = getWorkspaceStore();

    const warehouseCapacity = toNonNegNumber(
      body?.constraints?.warehouseCapacity,
      store.constraints.warehouseCapacity
    );
    const delayPenalty = toNonNegNumber(
      body?.constraints?.delayPenalty,
      store.constraints.delayPenalty
    );

    if (user.role === 'EXECUTIVE') {
      const totalBudget = toNonNegNumber(
        body?.constraints?.totalBudget,
        store.constraints.totalBudget
      );
      const rawRows = Array.isArray(body?.rows) ? body.rows : [];
      const sanitizedRows: SupplyRow[] = rawRows
        .filter(
          (r: Record<string, unknown>) =>
            typeof r?.Product === 'string' &&
            r.Product.trim().length > 0 &&
            typeof r?.Supplier === 'string' &&
            r.Supplier.trim().length > 0
        )
        .map((r: Record<string, unknown>, idx: number) => ({
          id:
            typeof r.id === 'string' && r.id.trim()
              ? r.id.trim()
              : `row-${Date.now()}-${idx}`,
          Product: String(r.Product).trim(),
          Supplier: String(r.Supplier).trim(),
          Unit_Cost: toNonNegNumber(r.Unit_Cost, 0),
          Selling_Price: toNonNegNumber(r.Selling_Price, 0),
          Lead_Time_Days: toNonNegNumber(r.Lead_Time_Days, 0),
          Max_Supply: toNonNegNumber(r.Max_Supply, 0),
          Forecast_Demand: toNonNegNumber(r.Forecast_Demand, 0),
        }));

      store.rows = sanitizedRows;
      store.constraints = {
        warehouseCapacity,
        delayPenalty,
        totalBudget,
      };

      const optimization = computeOptimization(store.rows, store.constraints);
      return NextResponse.json({
        rows: store.rows,
        constraints: store.constraints,
        optimization,
        scenarios: {
          restricted: false,
          scenarios: computeScenarioMatrix(store.rows, store.constraints),
        },
      });
    }

    // OPERATIONS role: preserve financial fields & budget strictly server-side
    const rawOpsRows = Array.isArray(body?.rows)
      ? (body.rows as OperationsRow[])
      : [];
    const existingById = new Map(store.rows.map((r) => [r.id, r]));

    const mergedRows: SupplyRow[] = rawOpsRows
      .filter(
        (r) =>
          typeof r?.Product === 'string' &&
          r.Product.trim().length > 0 &&
          typeof r?.Supplier === 'string' &&
          r.Supplier.trim().length > 0
      )
      .map((r, idx) => {
        const existing = r.id ? existingById.get(r.id) : undefined;
        return {
          id:
            typeof r.id === 'string' && r.id.trim()
              ? r.id.trim()
              : `row-${Date.now()}-${idx}`,
          Product: r.Product.trim(),
          Supplier: r.Supplier.trim(),
          Unit_Cost: existing ? existing.Unit_Cost : 500,
          Selling_Price: existing ? existing.Selling_Price : 800,
          Lead_Time_Days: toNonNegNumber(r.Lead_Time_Days, 0),
          Max_Supply: toNonNegNumber(r.Max_Supply, 0),
          Forecast_Demand: toNonNegNumber(r.Forecast_Demand, 0),
        };
      });

    store.rows = mergedRows;
    store.constraints = {
      ...store.constraints,
      warehouseCapacity,
      delayPenalty,
    };

    const execResult = computeOptimization(store.rows, store.constraints);
    return NextResponse.json({
      rows: store.rows.map((r) => ({
        id: r.id,
        Product: r.Product,
        Supplier: r.Supplier,
        Lead_Time_Days: r.Lead_Time_Days,
        Max_Supply: r.Max_Supply,
        Forecast_Demand: r.Forecast_Demand,
      })),
      constraints: {
        warehouseCapacity: store.constraints.warehouseCapacity,
        delayPenalty: store.constraints.delayPenalty,
      },
      optimization: sanitizeForOperations(execResult),
      scenarios: { restricted: true },
    });
  } catch {
    return NextResponse.json(
      { error: 'অপ্টিমাইজেশন গণনায় ত্রুটি হয়েছে।' },
      { status: 400 }
    );
  }
}
