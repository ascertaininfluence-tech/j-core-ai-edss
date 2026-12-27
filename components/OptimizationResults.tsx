'use client';

import { AlertTriangle, CheckCircle2, Info, Lock, XCircle } from 'lucide-react';
import type { OptimizationResult } from '@/lib/types';

interface OptimizationResultsProps {
  result: OptimizationResult | null;
  loading: boolean;
  uiLang: 'bn' | 'en';
}

export default function OptimizationResults({
  result,
  loading,
  uiLang,
}: OptimizationResultsProps) {
  const isEn = uiLang === 'en';
  if (loading && !result) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!result) return null;

  if (!result.feasible) {
    return (
      <section className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3">
        <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-red-900">
            {isEn ? 'Optimization Infeasible' : 'অপ্টিমাইজেশন সম্ভব হয়নি'}
          </h3>
          <p className="text-sm text-red-800 mt-1">
            {result.reason ||
              (isEn
                ? 'No valid solution exists within the current constraints.'
                : 'প্রদত্ত শর্তাবলীর মধ্যে কোনো বৈধ সমাধান পাওয়া যায়নি।')}
          </p>
        </div>
      </section>
    );
  }

  const maxSupplierUnits = Math.max(
    1,
    ...result.supplierAllocations.map((s) => s.units)
  );

  return (
    <div id="optimization-section" className="space-y-6">
      {/* KPI Metrics Row */}
      {result.role === 'EXECUTIVE' ? (
        <section
          aria-label="Executive Financial KPIs"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Total Order Units' : 'মোট অর্ডার পরিমাণ'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {result.metrics.totalUnits.toLocaleString('en-US')}{' '}
              {isEn ? 'pcs' : 'পিস'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              {isEn ? 'Warehouse Usage:' : 'গুদাম ব্যবহার:'}{' '}
              {result.metrics.warehouseUtilizationPercent}%
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Total Investment (Cash Used)' : 'মোট বিনিয়োগ (Cash Used)'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              ৳ {result.metrics.totalSpent.toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              {isEn ? 'Budget Used:' : 'বাজেট ব্যবহার:'}{' '}
              {result.metrics.budgetUtilizationPercent}%
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Projected Net Profit' : 'সম্ভাব্য নিট মুনাফা'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-800">
              ৳{' '}
              {result.metrics.totalProfit.toLocaleString('en-US', {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? 'After delay-risk penalty adjustment'
                : 'বিলম্ব ঝুঁকি খরচ সমন্বয়ের পর'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Return on Investment (ROI)' : 'গড় মুনাফার হার (ROI)'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {result.metrics.roiPercent.toFixed(1)}%
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? 'Return on total procurement spend'
                : 'মোট বিনিয়োগের ওপর রিটার্ন'}
            </p>
          </div>
        </section>
      ) : (
        <section
          aria-label="Operations KPIs"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Total Approved Orders' : 'মোট অনুমোদিত অর্ডার'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {result.metrics.totalUnits.toLocaleString('en-US')}{' '}
              {isEn ? 'pcs' : 'পিস'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? 'Approved by Simplex Optimizer'
                : 'Simplex অপ্টিমাইজার কর্তৃক অনুমোদিত'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {isEn ? 'Warehouse Utilization' : 'গুদাম ব্যবহারের হার'}
            </p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-800">
              {result.metrics.warehouseUtilizationPercent.toFixed(1)}%
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {isEn
                ? 'Allocated against max capacity'
                : 'মোট ধারণক্ষমতার বিপরীতে বরাদ্দ'}
            </p>
          </div>
        </section>
      )}

      {/* Factual Risk Alerts */}
      {result.riskAlerts.length > 0 && (
        <section aria-label="Risk and Cashflow Alerts" className="space-y-2.5">
          {result.riskAlerts.map((alert, idx) => {
            const styles =
              alert.severity === 'critical'
                ? 'bg-red-50 border-red-200 text-red-900'
                : alert.severity === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-slate-100 border-slate-200 text-slate-800';
            const Icon =
              alert.severity === 'critical'
                ? AlertTriangle
                : alert.severity === 'warning'
                  ? AlertTriangle
                  : Info;

            return (
              <div
                key={idx}
                className={`border rounded-xl px-4 py-3 flex items-start gap-3 ${styles}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed">
                  <span className="font-semibold">{alert.title}: </span>
                  <span>{alert.detail}</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Optimized Procurement Table + Supplier Allocation Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Optimized Table */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900">
                {isEn
                  ? '2. AI-Optimized Procurement Plan'
                  : '২. এআই অপ্টিমাইজড ক্রয় পরিকল্পনা'}
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
              {result.rows.length} {isEn ? 'options' : 'অপশন'}
            </span>
          </div>

          {result.role === 'OPERATIONS' && (
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {isEn
                  ? 'Security policy hides Unit Cost and Net Profit columns for Operations.'
                  : 'নিরাপত্তা নীতি অনুযায়ী পণ্যের ক্রয়মূল্য এবং নিট মুনাফার কলাম গোপন রাখা হয়েছে।'}
              </span>
            </div>
          )}

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">Product</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Supplier</th>
                  {result.role === 'EXECUTIVE' && (
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      Unit Cost
                    </th>
                  )}
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Lead Time
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Optimal Order
                  </th>
                  {result.role === 'EXECUTIVE' && (
                    <>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">
                        Total Cost
                      </th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Net Profit
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {result.role === 'EXECUTIVE'
                  ? result.rows.map((row) => (
                      <tr
                        key={row.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          row.Optimal_Order === 0
                            ? 'text-slate-400'
                            : 'text-slate-900'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium whitespace-nowrap">
                          {row.Product}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {row.Supplier}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          ৳ {row.Unit_Cost.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {row.Lead_Time_Days} দিন
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          <span
                            className={
                              row.Optimal_Order > 0
                                ? 'text-teal-800'
                                : 'text-slate-400'
                            }
                          >
                            {row.Optimal_Order.toLocaleString('en-US')} পিস
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          ৳ {row.Total_Cost.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                          ৳{' '}
                          {row.Net_Profit.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })}
                        </td>
                      </tr>
                    ))
                  : result.rows.map((row) => (
                      <tr
                        key={row.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          row.Optimal_Order === 0
                            ? 'text-slate-400'
                            : 'text-slate-900'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium whitespace-nowrap">
                          {row.Product}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {row.Supplier}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {row.Lead_Time_Days} দিন
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          <span
                            className={
                              row.Optimal_Order > 0
                                ? 'text-teal-800'
                                : 'text-slate-400'
                            }
                          >
                            {row.Optimal_Order.toLocaleString('en-US')} পিস
                          </span>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Supplier Allocation Bar Chart */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {isEn
                ? 'Supplier Order Allocation'
                : 'সাপ্লায়ার ভিত্তিক অর্ডার বণ্টন'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEn
                ? `Optimized unit distribution (Total ${result.metrics.totalUnits.toLocaleString('en-US')} pcs)`
                : `অপ্টিমাইজড ইউনিট বণ্টন (মোট ${result.metrics.totalUnits.toLocaleString('en-US')} পিস)`}
            </p>

            <div className="mt-6 space-y-5">
              {result.supplierAllocations.map((item) => {
                const widthPct = Math.max(
                  2,
                  Math.round((item.units / maxSupplierUnits) * 100)
                );
                return (
                  <div key={item.supplier}>
                    <div className="flex items-baseline justify-between text-xs sm:text-sm mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-3">
                        {item.supplier}
                      </span>
                      <span className="font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {item.units.toLocaleString('en-US')}{' '}
                        {isEn ? 'pcs' : 'পিস'} · {item.sharePercent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-md overflow-hidden">
                      <div
                        className="h-full bg-teal-700 rounded-md transition-all duration-300"
                        style={{
                          width: `${item.units === 0 ? 0 : widthPct}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>{isEn ? 'Active Suppliers' : 'সক্রিয় সাপ্লায়ার'}</span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {result.supplierAllocations.filter((s) => s.units > 0).length} /{' '}
              {result.supplierAllocations.length}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
