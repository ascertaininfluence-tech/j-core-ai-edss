'use client';

import { Shield, Scale, Rocket, Lock, ArrowUpRight } from 'lucide-react';
import type { ScenarioId, ScenarioMatrixResult } from '@/lib/types';

interface ScenarioWhatIfSectionProps {
  scenarios: ScenarioMatrixResult | null;
  uiLang: 'bn' | 'en';
  onApplyScenario?: (budgetLimit: number, delayPenalty: number) => void;
}

const SCENARIO_ICONS: Record<ScenarioId, typeof Shield> = {
  conservative: Shield,
  balanced: Scale,
  aggressive: Rocket,
};

export default function ScenarioWhatIfSection({
  scenarios,
  uiLang,
  onApplyScenario,
}: ScenarioWhatIfSectionProps) {
  const isEn = uiLang === 'en';
  if (!scenarios) return null;

  if (scenarios.restricted) {
    return (
      <section
        id="scenarios-section"
        className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3"
      >
        <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? 'Boardroom 3-Scenario Comparison (What-If Matrix)'
              : 'বোর্ডরুম ৩-সিনারিও কৌশল তুলনা (What-If Matrix)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {isEn
              ? 'Per security policy, budget (70% / 100% / 130%), capital, and profit strategy comparisons are restricted to Executive access.'
              : 'নিরাপত্তা নীতি অনুযায়ী বাজেট (৭০% / ১০০% / ১৩০%), বিনিয়োগ ও মুনাফা ভিত্তিক কৌশল তুলনা শুধুমাত্র Executive রোলের জন্য সংরক্ষিত।'}
          </p>
        </div>
      </section>
    );
  }

  const items = scenarios.scenarios;
  const maxMoney = Math.max(
    1,
    ...items.flatMap((s) => [s.totalSpent, Math.max(0, s.totalProfit)])
  );

  return (
    <section
      id="scenarios-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? 'Boardroom 3-Scenario Comparison (What-If Matrix)'
              : 'বোর্ডরুম ৩-সিনারিও কৌশল তুলনা (What-If Matrix)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEn
              ? 'Compare projected profit and cashflow across Conservative, Balanced, and Aggressive capital thresholds.'
              : 'বাজেট ও ঝুঁকির ভিন্ন ভিন্ন মাত্রায় কোম্পানির মুনাফা ও ক্যাশ-ফ্লোর তুলনামূলক চিত্র'}
          </p>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          70% · 100% · 130% Budget
        </span>
      </div>

      <div className="p-5 space-y-6">
        {/* 3-Column Scenario Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const Icon = SCENARIO_ICONS[item.id];
            const isBalanced = item.id === 'balanced';

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  isBalanced
                    ? 'border-teal-600 bg-teal-50/30'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-slate-900">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isBalanced ? 'text-teal-700' : 'text-slate-600'
                        }`}
                      />
                      <h3 className="text-sm font-semibold leading-snug">
                        {item.label}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                    {item.subtitle}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-200/80">
                    <p className="text-xs text-slate-500">
                      {isEn ? 'Projected Net Profit' : 'সম্ভাব্য নিট মুনাফা'}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                        ৳{' '}
                        {item.totalProfit.toLocaleString('en-US', {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                      <span className="text-xs font-semibold font-mono tabular-nums text-teal-800">
                        ROI: {item.roiPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <dt>{isEn ? 'Total Orders' : 'মোট অর্ডার'}</dt>
                      <dd className="font-mono tabular-nums font-medium text-slate-900">
                        {item.totalUnits.toLocaleString('en-US')}{' '}
                        {isEn ? 'pcs' : 'পিস'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{isEn ? 'Cash Required' : 'ক্যাশ প্রয়োজন'}</dt>
                      <dd className="font-mono tabular-nums font-medium text-slate-900">
                        ৳ {item.totalSpent.toLocaleString('en-US')}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{isEn ? 'Budget Limit' : 'বাজেট সীমা'}</dt>
                      <dd className="font-mono tabular-nums text-slate-700">
                        ৳ {item.budgetLimit.toLocaleString('en-US')}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>{isEn ? 'Delay Risk' : 'বিলম্ব ঝুঁকি'}</dt>
                      <dd className="font-mono tabular-nums text-slate-700">
                        ৳ {item.delayPenalty.toFixed(2)}/{isEn ? 'day' : 'দিন'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {onApplyScenario && (
                  <button
                    type="button"
                    disabled={isBalanced}
                    onClick={() =>
                      onApplyScenario(item.budgetLimit, item.delayPenalty)
                    }
                    className={`w-full h-9 px-3 flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      isBalanced
                        ? 'bg-teal-700/10 text-teal-900 cursor-default'
                        : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 cursor-pointer'
                    }`}
                  >
                    {isBalanced ? (
                      <span>
                        {isEn
                          ? 'Active Current Strategy'
                          : 'বর্তমান সক্রিয় কৌশল'}
                      </span>
                    ) : (
                      <>
                        <span>
                          {isEn
                            ? 'Apply This Strategy'
                            : 'এই কৌশল প্রয়োগ করুন'}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Comparative Grouped Bar Chart + Table */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 pt-2">
          {/* Grouped Horizontal Bar Chart */}
          <div className="xl:col-span-5 border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {isEn
                  ? 'Investment vs Net Profit'
                  : 'বিনিয়োগ বনাম নিট মুনাফা তুলনা'}
              </h3>
              <div className="flex items-center gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 inline-block" />
                  {isEn ? 'Spend (৳)' : 'বিনিয়োগ (৳)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-700 inline-block" />
                  {isEn ? 'Net Profit (৳)' : 'নিট মুনাফা (৳)'}
                </span>
              </div>
            </div>

            <div className="space-y-5">
              {items.map((item) => {
                const spentPct = Math.max(
                  2,
                  Math.round((item.totalSpent / maxMoney) * 100)
                );
                const profitPct = Math.max(
                  2,
                  Math.round(
                    (Math.max(0, item.totalProfit) / maxMoney) * 100
                  )
                );
                const shortName = item.label.split(' ')[0];

                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {shortName}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        ROI {item.roiPercent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2.5 bg-slate-100 rounded overflow-hidden">
                          <div
                            className="h-full bg-slate-700 rounded transition-all duration-300"
                            style={{
                              width: `${item.totalSpent === 0 ? 0 : spentPct}%`,
                            }}
                          />
                        </div>
                        <span className="w-24 text-right text-[11px] font-mono tabular-nums text-slate-700">
                          ৳{item.totalSpent.toLocaleString('en-US')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2.5 bg-slate-100 rounded overflow-hidden">
                          <div
                            className="h-full bg-teal-700 rounded transition-all duration-300"
                            style={{
                              width: `${item.totalProfit <= 0 ? 0 : profitPct}%`,
                            }}
                          />
                        </div>
                        <span className="w-24 text-right text-[11px] font-mono tabular-nums text-teal-800 font-medium">
                          ৳
                          {item.totalProfit.toLocaleString('en-US', {
                            maximumFractionDigits: 0,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comparative Matrix Table */}
          <div className="xl:col-span-7 border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      কৌশল (Scenario)
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      বাজেট সীমা (৳)
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      মোট অর্ডার
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      বিনিয়োগ (৳)
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      নিট মুনাফা (৳)
                    </th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">
                      ROI (%)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 ${
                        item.id === 'balanced' ? 'bg-teal-50/20' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {item.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        ৳ {item.budgetLimit.toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {item.totalUnits.toLocaleString('en-US')} পিস
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        ৳ {item.totalSpent.toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-teal-800 whitespace-nowrap">
                        ৳{' '}
                        {item.totalProfit.toLocaleString('en-US', {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {item.roiPercent.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
