export type UserRole = 'EXECUTIVE' | 'OPERATIONS';

export interface UserProfile {
  username: string;
  name: string;
  role: UserRole;
}

export interface SupplyRow {
  id: string;
  Product: string;
  Supplier: string;
  Unit_Cost: number;
  Selling_Price: number;
  Lead_Time_Days: number;
  Max_Supply: number;
  Forecast_Demand: number;
}

export interface OperationsRow {
  id: string;
  Product: string;
  Supplier: string;
  Lead_Time_Days: number;
  Max_Supply: number;
  Forecast_Demand: number;
}

export interface OptimizationConstraints {
  warehouseCapacity: number;
  delayPenalty: number;
  totalBudget: number;
}

export interface ExecutiveOptimizedRow extends SupplyRow {
  Effective_Profit: number;
  Optimal_Order: number;
  Total_Cost: number;
  Net_Profit: number;
}

export interface OperationsOptimizedRow extends OperationsRow {
  Optimal_Order: number;
}

export interface SupplierAllocation {
  supplier: string;
  units: number;
  sharePercent: number;
}

export interface RiskAlert {
  severity: 'warning' | 'critical' | 'info';
  title: string;
  detail: string;
}

export interface ExecutiveOptimizationResult {
  role: 'EXECUTIVE';
  feasible: boolean;
  reason?: string;
  rows: ExecutiveOptimizedRow[];
  metrics: {
    totalUnits: number;
    totalSpent: number;
    totalProfit: number;
    roiPercent: number;
    budgetUtilizationPercent: number;
    warehouseUtilizationPercent: number;
  };
  supplierAllocations: SupplierAllocation[];
  riskAlerts: RiskAlert[];
}

export interface OperationsOptimizationResult {
  role: 'OPERATIONS';
  feasible: boolean;
  reason?: string;
  rows: OperationsOptimizedRow[];
  metrics: {
    totalUnits: number;
    warehouseUtilizationPercent: number;
  };
  supplierAllocations: SupplierAllocation[];
  riskAlerts: RiskAlert[];
}

export type OptimizationResult =
  | ExecutiveOptimizationResult
  | OperationsOptimizationResult;

export interface PolicyDocumentSummary {
  id: string;
  fileName: string;
  chunkCount: number;
  charCount: number;
  indexingMode: 'vector' | 'lexical';
  uploadedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  matchedDocs?: string[];
}

export type ScenarioId = 'conservative' | 'balanced' | 'aggressive';

export interface ScenarioComparisonItem {
  id: ScenarioId;
  label: string;
  subtitle: string;
  budgetLimit: number;
  delayPenalty: number;
  feasible: boolean;
  totalUnits: number;
  totalSpent: number;
  totalProfit: number;
  roiPercent: number;
  warehouseUtilizationPercent: number;
}

export type ScenarioMatrixResult =
  | {
      restricted: false;
      scenarios: ScenarioComparisonItem[];
    }
  | {
      restricted: true;
    };

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: string;
}


