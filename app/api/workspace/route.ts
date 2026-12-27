import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import { DEFAULT_CONSTRAINTS, DEFAULT_SUPPLY_ROWS } from '@/lib/default-data';
import {
  computeOptimization,
  computeScenarioMatrix,
  sanitizeForOperations,
} from '@/lib/simplex';
import { getAuditLogsForRole, getWorkspaceStore } from '@/lib/store';

export async function GET(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  const store = getWorkspaceStore();
  const execResult = computeOptimization(store.rows, store.constraints);

  const telegramConfig = {
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    hasDefaultChatId: Boolean(process.env.TELEGRAM_CEO_CHAT_ID?.trim()),
  };

  if (user.role === 'EXECUTIVE') {
    return NextResponse.json({
      user,
      rows: store.rows,
      constraints: store.constraints,
      optimization: execResult,
      scenarios: {
        restricted: false,
        scenarios: computeScenarioMatrix(store.rows, store.constraints),
      },
      documents: store.documents,
      auditLogs: getAuditLogsForRole(user.role),
      telegramConfig,
    });
  }

  return NextResponse.json({
    user,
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
    documents: store.documents,
    auditLogs: getAuditLogsForRole(user.role),
    telegramConfig: { configured: false, hasDefaultChatId: false },
  });
}

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  const store = getWorkspaceStore();
  if (user.role === 'EXECUTIVE') {
    store.rows = DEFAULT_SUPPLY_ROWS.map((r) => ({ ...r }));
    store.constraints = { ...DEFAULT_CONSTRAINTS };
  } else {
    store.constraints.warehouseCapacity = DEFAULT_CONSTRAINTS.warehouseCapacity;
    store.constraints.delayPenalty = DEFAULT_CONSTRAINTS.delayPenalty;
    store.rows = DEFAULT_SUPPLY_ROWS.map((r) => ({ ...r }));
  }

  const execResult = computeOptimization(store.rows, store.constraints);
  if (user.role === 'EXECUTIVE') {
    return NextResponse.json({
      rows: store.rows,
      constraints: store.constraints,
      optimization: execResult,
      scenarios: {
        restricted: false,
        scenarios: computeScenarioMatrix(store.rows, store.constraints),
      },
      documents: store.documents,
    });
  }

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
    documents: store.documents,
  });
}
