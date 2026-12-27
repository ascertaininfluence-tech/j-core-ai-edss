import type { OptimizationConstraints, SupplyRow } from './types';

export const REQUIRED_COLUMNS = [
  'Product',
  'Supplier',
  'Unit_Cost',
  'Selling_Price',
  'Lead_Time_Days',
  'Max_Supply',
  'Forecast_Demand',
] as const;

export const OPERATIONS_COLUMNS = [
  'Product',
  'Supplier',
  'Lead_Time_Days',
  'Max_Supply',
  'Forecast_Demand',
] as const;

export const DEFAULT_CONSTRAINTS: OptimizationConstraints = {
  warehouseCapacity: 1500,
  delayPenalty: 1.5,
  totalBudget: 500000,
};

export const DEFAULT_SUPPLY_ROWS: SupplyRow[] = [
  {
    id: 'row-1',
    Product: 'Smart Watch X1',
    Supplier: 'Dhaka Local Tech',
    Unit_Cost: 1800,
    Selling_Price: 2600,
    Lead_Time_Days: 3,
    Max_Supply: 300,
    Forecast_Demand: 400,
  },
  {
    id: 'row-2',
    Product: 'Smart Watch X1',
    Supplier: 'Shenzhen Global Import',
    Unit_Cost: 1350,
    Selling_Price: 2600,
    Lead_Time_Days: 25,
    Max_Supply: 600,
    Forecast_Demand: 400,
  },
  {
    id: 'row-3',
    Product: 'Wireless Earbuds Pro',
    Supplier: 'Dhaka Local Tech',
    Unit_Cost: 950,
    Selling_Price: 1550,
    Lead_Time_Days: 2,
    Max_Supply: 400,
    Forecast_Demand: 550,
  },
  {
    id: 'row-4',
    Product: 'Power Bank 20000mAh',
    Supplier: 'Chittagong Port Traders',
    Unit_Cost: 1100,
    Selling_Price: 1750,
    Lead_Time_Days: 7,
    Max_Supply: 450,
    Forecast_Demand: 380,
  },
];

export function generateCsvContent(rows: SupplyRow[]): string {
  const header = REQUIRED_COLUMNS.join(',');
  const lines = rows.map((row) =>
    REQUIRED_COLUMNS.map((col) => {
      const val = String(row[col] ?? '');
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(',')
  );
  return '\uFEFF' + [header, ...lines].join('\n');
}
