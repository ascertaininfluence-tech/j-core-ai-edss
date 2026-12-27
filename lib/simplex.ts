import type {
  ExecutiveOptimizationResult,
  ExecutiveOptimizedRow,
  OptimizationConstraints,
  OperationsOptimizationResult,
  OperationsOptimizedRow,
  RiskAlert,
  ScenarioComparisonItem,
  SupplierAllocation,
  SupplyRow,
} from './types';

interface SimplexResult {
  success: boolean;
  x: number[];
  objectiveValue: number;
  reason?: string;
}

const EPS = 1e-9;
const MAX_ITERATIONS = 5000;

/**
 * Solves: maximize c^T x
 * subject to A x <= b, x >= 0
 * Assumes b >= 0 so slack variables form an immediate initial basic feasible solution.
 * Uses Bland's Rule to prevent degenerate cycling.
 */
export function solveMaxLP(
  c: number[],
  A: number[][],
  b: number[]
): SimplexResult {
  const n = c.length;
  const m = A.length;

  if (n === 0) {
    return { success: true, x: [], objectiveValue: 0 };
  }

  for (let i = 0; i < m; i++) {
    if (!Number.isFinite(b[i]) || b[i] < -EPS) {
      return {
        success: false,
        x: new Array(n).fill(0),
        objectiveValue: 0,
        reason: 'সীমা বা চাহিদার মান ঋণাত্মক হতে পারবে না।',
      };
    }
  }

  const totalCols = n + m;
  const rhsCol = totalCols;
  const tableau: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(totalCols + 1).fill(0)
  );

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      tableau[i][j] = A[i][j];
    }
    tableau[i][n + i] = 1;
    tableau[i][rhsCol] = Math.max(0, b[i]);
  }

  // Objective row: minimize -c^T x  => row coefficients are -c[j]
  for (let j = 0; j < n; j++) {
    tableau[m][j] = -c[j];
  }

  const basis: number[] = Array.from({ length: m }, (_, i) => n + i);

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    // Bland's rule: first column with negative reduced cost (< -EPS)
    let entering = -1;
    for (let j = 0; j < totalCols; j++) {
      if (tableau[m][j] < -EPS) {
        entering = j;
        break;
      }
    }

    if (entering === -1) {
      // Optimal solution reached
      const x = new Array(n).fill(0);
      for (let i = 0; i < m; i++) {
        if (basis[i] < n) {
          x[basis[i]] = Math.max(0, tableau[i][rhsCol]);
        }
      }
      return {
        success: true,
        x,
        objectiveValue: tableau[m][rhsCol],
      };
    }

    // Minimum ratio test with Bland's tie-breaking on smallest basis index
    let leaving = -1;
    let minRatio = Infinity;
    for (let i = 0; i < m; i++) {
      const a = tableau[i][entering];
      if (a > EPS) {
        const ratio = tableau[i][rhsCol] / a;
        if (
          ratio < minRatio - EPS ||
          (Math.abs(ratio - minRatio) <= EPS &&
            leaving !== -1 &&
            basis[i] < basis[leaving])
        ) {
          minRatio = ratio;
          leaving = i;
        }
      }
    }

    if (leaving === -1) {
      return {
        success: false,
        x: new Array(n).fill(0),
        objectiveValue: 0,
        reason: 'সমস্যাটি আনবাউন্ডেড (Max_Supply সীমা যাচাই করুন)।',
      };
    }

    // Pivot on (leaving, entering)
    const pivotVal = tableau[leaving][entering];
    for (let j = 0; j <= rhsCol; j++) {
      tableau[leaving][j] /= pivotVal;
    }

    for (let i = 0; i <= m; i++) {
      if (i === leaving) continue;
      const factor = tableau[i][entering];
      if (Math.abs(factor) > EPS) {
        for (let j = 0; j <= rhsCol; j++) {
          tableau[i][j] -= factor * tableau[leaving][j];
        }
      }
    }

    basis[leaving] = entering;
  }

  return {
    success: false,
    x: new Array(n).fill(0),
    objectiveValue: 0,
    reason: 'সর্বোচ্চ ইটারেশন সীমা অতিক্রম করেছে।',
  };
}

export function computeOptimization(
  rows: SupplyRow[],
  constraints: OptimizationConstraints
): ExecutiveOptimizationResult {
  if (rows.length === 0) {
    return {
      role: 'EXECUTIVE',
      feasible: false,
      reason: 'অপ্টিমাইজেশনের জন্য কমপক্ষে ১টি প্রোডাক্ট ও সাপ্লায়ার সারি প্রয়োজন।',
      rows: [],
      metrics: {
        totalUnits: 0,
        totalSpent: 0,
        totalProfit: 0,
        roiPercent: 0,
        budgetUtilizationPercent: 0,
        warehouseUtilizationPercent: 0,
      },
      supplierAllocations: [],
      riskAlerts: [],
    };
  }

  const effectiveProfits = rows.map(
    (r) => r.Selling_Price - r.Unit_Cost - r.Lead_Time_Days * constraints.delayPenalty
  );

  const A: number[][] = [];
  const b: number[] = [];

  // 1. Budget constraint
  A.push(rows.map((r) => r.Unit_Cost));
  b.push(constraints.totalBudget);

  // 2. Warehouse capacity constraint
  A.push(rows.map(() => 1));
  b.push(constraints.warehouseCapacity);

  // 3. Forecast demand constraint per unique product
  const uniqueProducts = Array.from(new Set(rows.map((r) => r.Product)));
  for (const prod of uniqueProducts) {
    const firstMatch = rows.find((r) => r.Product === prod);
    A.push(rows.map((r) => (r.Product === prod ? 1 : 0)));
    b.push(firstMatch ? firstMatch.Forecast_Demand : 0);
  }

  // 4. Individual supplier max supply upper bounds
  for (let i = 0; i < rows.length; i++) {
    const upperRow = new Array(rows.length).fill(0);
    upperRow[i] = 1;
    A.push(upperRow);
    b.push(rows[i].Max_Supply);
  }

  const lp = solveMaxLP(effectiveProfits, A, b);

  if (!lp.success) {
    return {
      role: 'EXECUTIVE',
      feasible: false,
      reason:
        lp.reason ||
        'প্রদত্ত শর্তাবলীর মধ্যে অপ্টিমাইজেশন সম্ভব হয়নি।',
      rows: [],
      metrics: {
        totalUnits: 0,
        totalSpent: 0,
        totalProfit: 0,
        roiPercent: 0,
        budgetUtilizationPercent: 0,
        warehouseUtilizationPercent: 0,
      },
      supplierAllocations: [],
      riskAlerts: [],
    };
  }

  // Round to nearest integer and repair if fractional rounding exceeds budget/capacity
  const roundedOrders = lp.x.map((val) => Math.max(0, Math.round(val)));

  const currentSpent = () =>
    roundedOrders.reduce((s, o, idx) => s + o * rows[idx].Unit_Cost, 0);
  const currentUnits = () => roundedOrders.reduce((s, o) => s + o, 0);

  let guard = 0;
  while (
    guard < 50 &&
    (currentSpent() > constraints.totalBudget + EPS ||
      currentUnits() > constraints.warehouseCapacity + EPS)
  ) {
    guard += 1;
    // Prefer trimming a row that was rounded upward from lp.x[i]
    let trimIdx = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < roundedOrders.length; i++) {
      if (roundedOrders[i] <= 0) continue;
      const fracLift = roundedOrders[i] - lp.x[i];
      if (fracLift > bestScore) {
        bestScore = fracLift;
        trimIdx = i;
      }
    }
    if (trimIdx === -1) break;
    roundedOrders[trimIdx] -= 1;
  }

  const optimizedRows: ExecutiveOptimizedRow[] = rows.map((r, idx) => {
    const eff = effectiveProfits[idx];
    const order = roundedOrders[idx];
    const totalCost = order * r.Unit_Cost;
    const netProfit = order * eff;
    return {
      ...r,
      Effective_Profit: Number(eff.toFixed(2)),
      Optimal_Order: order,
      Total_Cost: Number(totalCost.toFixed(2)),
      Net_Profit: Number(netProfit.toFixed(2)),
    };
  });

  const totalUnits = optimizedRows.reduce((s, r) => s + r.Optimal_Order, 0);
  const totalSpent = optimizedRows.reduce((s, r) => s + r.Total_Cost, 0);
  const totalProfit = optimizedRows.reduce((s, r) => s + r.Net_Profit, 0);
  const roiPercent = totalSpent > 0 ? (totalProfit / totalSpent) * 100 : 0;
  const budgetUtilizationPercent =
    constraints.totalBudget > 0
      ? (totalSpent / constraints.totalBudget) * 100
      : 0;
  const warehouseUtilizationPercent =
    constraints.warehouseCapacity > 0
      ? (totalUnits / constraints.warehouseCapacity) * 100
      : 0;

  // Group by supplier
  const supplierMap = new Map<string, number>();
  for (const r of optimizedRows) {
    supplierMap.set(
      r.Supplier,
      (supplierMap.get(r.Supplier) ?? 0) + r.Optimal_Order
    );
  }
  const supplierAllocations: SupplierAllocation[] = Array.from(
    supplierMap.entries()
  ).map(([supplier, units]) => ({
    supplier,
    units,
    sharePercent: totalUnits > 0 ? (units / totalUnits) * 100 : 0,
  }));

  // Generate factual risk alerts strictly from computed data
  const riskAlerts: RiskAlert[] = [];

  if (budgetUtilizationPercent >= 95) {
    riskAlerts.push({
      severity: 'warning',
      title: 'ক্যাশ বাজেট সীমা প্রায় পূর্ণ (Budget Bottleneck)',
      detail: `মোট ৳${constraints.totalBudget.toLocaleString('en-US')} বাজেটের ${budgetUtilizationPercent.toFixed(1)}% (৳${totalSpent.toLocaleString('en-US')}) ব্যবহৃত হচ্ছে। চাহিদা পূরণে অতিরিক্ত মূলধন বা পেমেন্ট টার্ম সমন্বয় বিবেচনা করুন।`,
    });
  }

  if (warehouseUtilizationPercent >= 92) {
    riskAlerts.push({
      severity: 'warning',
      title: 'গুদাম ধারণক্ষমতা চাপ (Warehouse Capacity)',
      detail: `গুদামের ${constraints.warehouseCapacity.toLocaleString('en-US')} পিস ক্ষমতার ${warehouseUtilizationPercent.toFixed(1)}% (${totalUnits.toLocaleString('en-US')} পিস) পূর্ণ হয়েছে।`,
    });
  }

  // Unmet forecast demand check
  const demandByProduct = new Map<string, number>();
  const orderedByProduct = new Map<string, number>();
  for (const r of optimizedRows) {
    if (!demandByProduct.has(r.Product)) {
      demandByProduct.set(r.Product, r.Forecast_Demand);
    }
    orderedByProduct.set(
      r.Product,
      (orderedByProduct.get(r.Product) ?? 0) + r.Optimal_Order
    );
  }

  const unmetProducts: string[] = [];
  for (const [prod, demand] of demandByProduct.entries()) {
    const ordered = orderedByProduct.get(prod) ?? 0;
    if (ordered < demand) {
      unmetProducts.push(`${prod} (${ordered}/${demand} পিস)`);
    }
  }
  if (unmetProducts.length > 0) {
    riskAlerts.push({
      severity: 'critical',
      title: 'চাহিদার তুলনায় স্টক ঘাটতির ঝুঁকি (Unmet Demand)',
      detail: `বাজেট বা সরবরাহ সীমার কারণে এই পণ্যগুলোর সম্পূর্ণ চাহিদা পূরণ হচ্ছে না: ${unmetProducts.join(', ')}।`,
    });
  }

  // Long lead time exposure check
  const highLeadRows = optimizedRows.filter(
    (r) => r.Optimal_Order > 0 && r.Lead_Time_Days >= 15
  );
  if (highLeadRows.length > 0) {
    const names = highLeadRows
      .map((r) => `${r.Product} – ${r.Supplier} (${r.Lead_Time_Days} দিন)`)
      .join(', ');
    riskAlerts.push({
      severity: 'info',
      title: 'দীর্ঘ লিড-টাইম ঝুঁকি (Lead-Time Exposure)',
      detail: `অপ্টিমাইজড অর্ডারে দীর্ঘ ডেলিভারি সময়ের সাপ্লায়ার অন্তর্ভুক্ত রয়েছে: ${names}। স্টকআউট এড়াতে আগাম অর্ডার নিশ্চিত করুন।`,
    });
  }

  // Negative profit rows warning
  const lossRows = optimizedRows.filter((r) => r.Effective_Profit <= 0);
  if (lossRows.length > 0) {
    riskAlerts.push({
      severity: 'critical',
      title: 'অলাভজনক সাপ্লায়ার অপশন শনাক্ত',
      detail: `${lossRows.map((r) => `${r.Product} (${r.Supplier})`).join(', ')}-এর কার্যকর মুনাফা শূন্য বা ঋণাত্মক হওয়ায় শূন্য ইউনিট বরাদ্দ করা হয়েছে।`,
    });
  }

  return {
    role: 'EXECUTIVE',
    feasible: true,
    rows: optimizedRows,
    metrics: {
      totalUnits,
      totalSpent: Number(totalSpent.toFixed(2)),
      totalProfit: Number(totalProfit.toFixed(2)),
      roiPercent: Number(roiPercent.toFixed(2)),
      budgetUtilizationPercent: Number(budgetUtilizationPercent.toFixed(1)),
      warehouseUtilizationPercent: Number(warehouseUtilizationPercent.toFixed(1)),
    },
    supplierAllocations,
    riskAlerts,
  };
}

export function sanitizeForOperations(
  execResult: ExecutiveOptimizationResult
): OperationsOptimizationResult {
  if (!execResult.feasible) {
    return {
      role: 'OPERATIONS',
      feasible: false,
      reason: execResult.reason,
      rows: [],
      metrics: {
        totalUnits: 0,
        warehouseUtilizationPercent: 0,
      },
      supplierAllocations: [],
      riskAlerts: [],
    };
  }

  const opsRows: OperationsOptimizedRow[] = execResult.rows.map((r) => ({
    id: r.id,
    Product: r.Product,
    Supplier: r.Supplier,
    Lead_Time_Days: r.Lead_Time_Days,
    Max_Supply: r.Max_Supply,
    Forecast_Demand: r.Forecast_Demand,
    Optimal_Order: r.Optimal_Order,
  }));

  // Filter out financial/budget alerts for Operations role
  const opsAlerts: RiskAlert[] = execResult.riskAlerts
    .filter((a) => !a.title.includes('বাজেট') && !a.title.includes('মুনাফা'))
    .map((a) => ({
      ...a,
      detail: a.detail.replace(/বাজেট বা /g, ''),
    }));

  return {
    role: 'OPERATIONS',
    feasible: true,
    rows: opsRows,
    metrics: {
      totalUnits: execResult.metrics.totalUnits,
      warehouseUtilizationPercent: execResult.metrics.warehouseUtilizationPercent,
    },
    supplierAllocations: execResult.supplierAllocations,
    riskAlerts: opsAlerts,
  };
}

export function computeScenarioMatrix(
  rows: SupplyRow[],
  baseConstraints: OptimizationConstraints
): ScenarioComparisonItem[] {
  const specs: Array<{
    id: 'conservative' | 'balanced' | 'aggressive';
    label: string;
    subtitle: string;
    budgetFactor: number;
    penaltyFactor: number;
  }> = [
    {
      id: 'conservative',
      label: 'Conservative (কম ঝুঁকি / ৭০% বাজেট)',
      subtitle: 'সংরক্ষিত বাজেট ও ডেলিভারি বিলম্ব ঝুঁকি বেশি ধরা হয়েছে',
      budgetFactor: 0.7,
      penaltyFactor: 1.5,
    },
    {
      id: 'balanced',
      label: 'Balanced (AI প্রস্তাবিত / ১০০% বাজেট)',
      subtitle: 'বর্তমান নির্ধারিত বাজেট ও স্বাভাবিক ঝুঁকি পেনাল্টি',
      budgetFactor: 1.0,
      penaltyFactor: 1.0,
    },
    {
      id: 'aggressive',
      label: 'Aggressive (সর্বোচ্চ বৃদ্ধি / ১৩০% বাজেট)',
      subtitle: 'বর্ধিত মূলধন ও দ্রুত ডেলিভারি সক্ষমতা ধরা হয়েছে',
      budgetFactor: 1.3,
      penaltyFactor: 0.7,
    },
  ];

  return specs.map((spec) => {
    const budgetLimit = Math.round(baseConstraints.totalBudget * spec.budgetFactor);
    const delayPenalty = Number(
      (baseConstraints.delayPenalty * spec.penaltyFactor).toFixed(2)
    );

    const res = computeOptimization(rows, {
      warehouseCapacity: baseConstraints.warehouseCapacity,
      totalBudget: budgetLimit,
      delayPenalty,
    });

    if (!res.feasible) {
      return {
        id: spec.id,
        label: spec.label,
        subtitle: spec.subtitle,
        budgetLimit,
        delayPenalty,
        feasible: false,
        totalUnits: 0,
        totalSpent: 0,
        totalProfit: 0,
        roiPercent: 0,
        warehouseUtilizationPercent: 0,
      };
    }

    return {
      id: spec.id,
      label: spec.label,
      subtitle: spec.subtitle,
      budgetLimit,
      delayPenalty,
      feasible: true,
      totalUnits: res.metrics.totalUnits,
      totalSpent: res.metrics.totalSpent,
      totalProfit: res.metrics.totalProfit,
      roiPercent: Number(res.metrics.roiPercent.toFixed(1)),
      warehouseUtilizationPercent: res.metrics.warehouseUtilizationPercent,
    };
  });
}

