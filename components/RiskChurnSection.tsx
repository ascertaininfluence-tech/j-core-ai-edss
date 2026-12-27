'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Lock,
  Package,
  TrendingDown,
} from 'lucide-react';
import type { OperationsRow, SupplyRow, UserRole } from '@/lib/types';

interface RiskChurnSectionProps {
  role: UserRole;
  uiLang: 'bn' | 'en';
  rows: Array<SupplyRow | OperationsRow>;
}

interface CustomerChurnRow {
  customerName: string;
  lastMonthOrder: number;
  currentMonthOrder: number;
  daysSinceLastBuy: number;
  dropPct: number;
  highRisk: boolean;
}

const SAMPLE_CUSTOMERS = [
  {
    customerName: 'মেট্রো ইলেকট্রনিক্স (ঢাকা)',
    lastMonthOrder: 450,
    currentMonthOrder: 180,
    daysSinceLastBuy: 18,
  },
  {
    customerName: 'চট্টগ্রাম ট্রেডার্স',
    lastMonthOrder: 300,
    currentMonthOrder: 320,
    daysSinceLastBuy: 4,
  },
  {
    customerName: 'নোয়াখালী ডিজিটাল শপ',
    lastMonthOrder: 200,
    currentMonthOrder: 60,
    daysSinceLastBuy: 25,
  },
];

export default function RiskChurnSection({
  role,
  uiLang,
  rows,
}: RiskChurnSectionProps) {
  const [activeTab, setActiveTab] = useState<'fx' | 'churn'>(
    role === 'EXECUTIVE' ? 'fx' : 'churn'
  );
  const isEn = uiLang === 'en';
  const [baseUsd, setBaseUsd] = useState(120.0);
  const [newUsd, setNewUsd] = useState(125.0);
  const [lcTaxPct, setLcTaxPct] = useState(8.0);

  const fxMultiplier = useMemo(() => {
    const safeBase = baseUsd > 0 ? baseUsd : 120;
    return (newUsd / safeBase) * (1 + lcTaxPct / 100);
  }, [baseUsd, newUsd, lcTaxPct]);

  const fxRows = useMemo(() => {
    if (role !== 'EXECUTIVE') return [];
    return (rows as SupplyRow[]).map((row) => {
      const isImport = row.Lead_Time_Days > 10;
      const adjustedUnitCost = isImport
        ? row.Unit_Cost * fxMultiplier
        : row.Unit_Cost;
      const newMarginPerUnit = row.Selling_Price - adjustedUnitCost;
      const needsPriceAdjustment = newMarginPerUnit < row.Unit_Cost * 0.15;
      const recommendedNewPrice = needsPriceAdjustment
        ? adjustedUnitCost * 1.25
        : row.Selling_Price;

      return {
        ...row,
        isImport,
        adjustedUnitCost,
        newMarginPerUnit,
        recommendedNewPrice,
        needsPriceAdjustment,
      };
    });
  }, [role, rows, fxMultiplier]);

  const customerRows: CustomerChurnRow[] = useMemo(
    () =>
      SAMPLE_CUSTOMERS.map((c) => {
        const dropPct =
          c.lastMonthOrder > 0
            ? Number(
                (
                  ((c.lastMonthOrder - c.currentMonthOrder) /
                    c.lastMonthOrder) *
                  100
                ).toFixed(1)
              )
            : 0;
        return {
          ...c,
          dropPct,
          highRisk: dropPct > 40,
        };
      }),
    []
  );

  const deadStockRows = useMemo(
    () => rows.filter((r) => r.Forecast_Demand < r.Max_Supply * 0.5),
    [rows]
  );

  const importCount = fxRows.filter((r) => r.isImport).length;
  const repricingCount = fxRows.filter((r) => r.needsPriceAdjustment).length;

  return (
    <section
      id="risk-churn-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? 'Foreign Exchange (FX) Risk & Customer/Stock Intelligence'
              : 'বৈদেশিক মুদ্রা (FX) ঝুঁকি ও কাস্টমার/স্টক ইন্টেলিজেন্স'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEn
              ? 'USD/BDT & LC cost simulation, customer churn alerts, and dead-stock clearance suggestions'
              : 'ডলার রেট ও এলসি চার্জ সিমুলেশন, কাস্টমার চার্ণ সতর্কতা এবং ডেড-স্টক ক্লিয়ারেন্স পরামর্শ'}
          </p>
        </div>

        {/* Segmented Tab Controls */}
        <div
          role="tablist"
          aria-label="FX and Churn Tabs"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fx'}
            onClick={() => setActiveTab('fx')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'fx'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'USD/BDT FX Impact' : 'ডলার রেট (USD/BDT) ইমপ্যাক্ট'}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'churn'}
            onClick={() => setActiveTab('churn')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'churn'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Dead-Stock & Churn' : 'ডেড-স্টক ও কাস্টমার চার্ণ'}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'fx' ? (
        role !== 'EXECUTIVE' ? (
          <div className="p-6 flex items-start gap-3 text-sm text-slate-600">
            <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <p>
              {isEn ? (
                <>
                  FX Risk &amp; Margin Intelligence is restricted to Executive access. As Operations, you may inspect{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('churn')}
                    className="font-medium text-teal-700 underline cursor-pointer"
                  >
                    Dead-Stock &amp; Churn
                  </button>
                  .
                </>
              ) : (
                <>
                  নিরাপত্তা নীতি অনুযায়ী ডলার রেট (FX) ও ক্রয়-বিক্রয়মূল্য সিমুলেটর শুধুমাত্র Executive রোলের জন্য সংরক্ষিত। Operations রোল হিসেবে আপনি{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('churn')}
                    className="font-medium text-teal-700 underline cursor-pointer"
                  >
                    ডেড-স্টক ও কাস্টমার চার্ণ
                  </button>{' '}
                  ট্যাবটি দেখতে পারেন।
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            <p className="text-xs text-slate-600">
              {isEn
                ? 'Simulate the unit-cost and margin impact on international suppliers (Lead Time > 10 days) when USD exchange rate or LC charges rise:'
                : 'আন্তর্জাতিক সাপ্লায়ারদের (Lead Time > ১০ দিন) ক্ষেত্রে ডলারের বিনিময় হার বা এলসি (LC) চার্জ বাড়লে ইউনিট খরচ ও মুনাফার ওপর প্রভাব দেখুন:'}
            </p>

            {/* FX Simulator Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <label
                  htmlFor="base-usd"
                  className="block text-xs font-medium text-slate-700"
                >
                  {isEn ? 'Baseline USD Rate (৳)' : 'বর্তমান ডলার রেট (৳)'}
                </label>
                <input
                  id="base-usd"
                  type="number"
                  min={50}
                  step={0.5}
                  value={baseUsd}
                  onChange={(e) =>
                    setBaseUsd(Math.max(1, Number(e.target.value) || 120))
                  }
                  className="mt-1.5 w-full h-9 px-3 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="new-usd"
                    className="font-medium text-slate-700"
                  >
                    {isEn ? 'Projected USD Rate (৳)' : 'সম্ভাব্য নতুন ডলার রেট (৳)'}
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    ৳ {newUsd.toFixed(1)}
                  </span>
                </div>
                <input
                  id="new-usd"
                  type="range"
                  min={115}
                  max={140}
                  step={0.5}
                  value={newUsd}
                  onChange={(e) => setNewUsd(Number(e.target.value))}
                  className="mt-2.5 w-full accent-teal-700 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>115</span>
                  <span>127.5</span>
                  <span>140</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="lc-tax"
                    className="font-medium text-slate-700"
                  >
                    {isEn
                      ? 'Import Duty & LC Charge (%)'
                      : 'আমদানি শুল্ক ও LC চার্জ (%)'}
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {lcTaxPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  id="lc-tax"
                  type="range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={lcTaxPct}
                  onChange={(e) => setLcTaxPct(Number(e.target.value))}
                  className="mt-2.5 w-full accent-teal-700 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>0%</span>
                  <span>12.5%</span>
                  <span>25%</span>
                </div>
              </div>
            </div>

            {/* Unboxed FX Metadata Strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>
                {isEn ? 'Effective FX Multiplier:' : 'কার্যকর FX গুণক:'}{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {fxMultiplier.toFixed(3)}x
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn ? 'Import-Dependent Lines:' : 'আমদানি নির্ভর অপশন:'}{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {importCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn ? 'Repricing Recommended:' : 'মূল্য সমন্বয় প্রস্তাবিত:'}{' '}
                <strong className="font-mono tabular-nums text-amber-700">
                  {repricingCount}
                </strong>
              </span>
            </div>

            {/* FX Impact Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4 whitespace-nowrap">Product</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">Supplier</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Unit Cost (৳)
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Adjusted Cost (৳)
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Selling Price (৳)
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Recommended Price (৳)
                      </th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        New Margin / Unit
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                    {fxRows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {r.Product}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          {r.Supplier}
                          {r.isImport && (
                            <span className="ml-1.5 text-[11px] text-slate-500">
                              (Import)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          ৳ {r.Unit_Cost.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          ৳{' '}
                          {r.adjustedUnitCost.toLocaleString('en-US', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          ৳ {r.Selling_Price.toLocaleString('en-US')}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            r.needsPriceAdjustment
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          ৳{' '}
                          {r.recommendedNewPrice.toLocaleString('en-US', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            r.newMarginPerUnit <= 0
                              ? 'text-red-700'
                              : 'text-teal-800'
                          }`}
                        >
                          ৳{' '}
                          {r.newMarginPerUnit.toLocaleString('en-US', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="p-5 space-y-6">
          {/* 1. Customer Churn Risk Table */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {isEn
                ? '1. Customer Churn Risk Monitor'
                : '১. কাস্টমার চার্ণ (Churn) ঝুঁকি তালিকা'}
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4 whitespace-nowrap">
                        Customer Name
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Last Month Order
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Current Month Order
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Days Since Last Buy
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Drop (%)
                      </th>
                      <th className="py-2.5 px-4 whitespace-nowrap">
                        Churn Risk
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                    {customerRows.map((c) => (
                      <tr key={c.customerName} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {c.customerName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {c.lastMonthOrder.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                          {c.currentMonthOrder.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {c.daysSinceLastBuy} দিন
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                            c.dropPct > 40 ? 'text-red-700' : 'text-teal-800'
                          }`}
                        >
                          {c.dropPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {c.highRisk ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>High Risk (অবিলম্বে কল করুন)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Safe</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 2. Dead-Stock Clearance Recommendations */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {isEn
                ? '2. Dead-Stock Clearance Recommendations'
                : '২. ডেড-স্টক ক্লিয়ারেন্স পরামর্শ'}
            </h3>

            {deadStockRows.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-xs sm:text-sm text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                <span>
                  {isEn
                    ? 'No dead-stock risk detected in the current dataset (all products have demand above 50% of max supply).'
                    : 'বর্তমান ডেটাসেটে কোনো পণ্যে অতিরিক্ত ডেড-স্টকের ঝুঁকি শনাক্ত হয়নি (সব পণ্যের চাহিদা সরবরাহ ক্ষমতার ৫০%-এর উপরে রয়েছে)।'}
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {deadStockRows.map((row) => (
                  <div
                    key={row.id}
                    className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900"
                  >
                    <Package className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>
                        {row.Product} ({row.Supplier}):
                      </strong>{' '}
                      {isEn ? (
                        <>
                          Supply ({row.Max_Supply} pcs) far exceeds demand ({row.Forecast_Demand} pcs). Recommend a{' '}
                          <strong>10% Bundle Discount</strong> to accelerate cashflow.
                        </>
                      ) : (
                        <>
                          চাহিদার ({row.Forecast_Demand} পিস) তুলনায় সরবরাহ ({row.Max_Supply} পিস) অনেক বেশি। ক্যাশ-ফ্লো সচল রাখতে{' '}
                          <strong>১০% বান্ডেল ডিসকাউন্ট</strong> দেওয়ার পরামর্শ দেওয়া হচ্ছে।
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
