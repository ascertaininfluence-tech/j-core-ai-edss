'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Play, Lock, Upload, Download } from 'lucide-react';
import type { OperationsRow, SupplyRow, UserRole } from '@/lib/types';

interface DataEditorTableProps {
  role: UserRole;
  uiLang: 'bn' | 'en';
  rows: Array<SupplyRow | OperationsRow>;
  dirty: boolean;
  optimizing: boolean;
  busyAction: string | null;
  onRowsChange: (nextRows: Array<SupplyRow | OperationsRow>) => void;
  onRunOptimize: () => void;
  onUploadTable: (file: File) => Promise<void>;
  onDownloadSampleCsv: () => void;
}

export default function DataEditorTable({
  role,
  uiLang,
  rows,
  dirty,
  optimizing,
  busyAction,
  onRowsChange,
  onRunOptimize,
  onUploadTable,
  onDownloadSampleCsv,
}: DataEditorTableProps) {
  const [search, setSearch] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const isEn = uiLang === 'en';

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.Product.toLowerCase().includes(q) ||
        r.Supplier.toLowerCase().includes(q)
    );
  }, [rows, search]);

  function updateField(
    id: string,
    field: keyof SupplyRow,
    rawValue: string
  ) {
    const isNumeric = field !== 'Product' && field !== 'Supplier' && field !== 'id';
    const nextValue = isNumeric ? Math.max(0, Number(rawValue) || 0) : rawValue;

    onRowsChange(
      rows.map((row) => (row.id === id ? { ...row, [field]: nextValue } : row))
    );
  }

  function addRow() {
    const newId = `row-${Date.now()}`;
    if (role === 'EXECUTIVE') {
      const next: SupplyRow = {
        id: newId,
        Product: 'নতুন পণ্য',
        Supplier: 'Local Express',
        Unit_Cost: 500,
        Selling_Price: 850,
        Lead_Time_Days: 5,
        Max_Supply: 300,
        Forecast_Demand: 250,
      };
      onRowsChange([...rows, next]);
    } else {
      const next: OperationsRow = {
        id: newId,
        Product: 'নতুন পণ্য',
        Supplier: 'Local Express',
        Lead_Time_Days: 5,
        Max_Supply: 300,
        Forecast_Demand: 250,
      };
      onRowsChange([...rows, next]);
    }
  }

  function removeRow(id: string) {
    onRowsChange(rows.filter((r) => r.id !== id));
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onUploadTable(file);
    } catch {
      // Error notice is handled by EdssApp
    } finally {
      e.target.value = '';
    }
  }

  async function handleDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      try {
        await onUploadTable(file);
      } catch {
        // Error notice is handled by EdssApp
      }
    }
  }

  return (
    <section
      id="data-section"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => void handleDrop(e)}
      className={`bg-white border rounded-xl overflow-hidden transition-colors ${
        dragActive ? 'border-teal-600 ring-2 ring-teal-600/20' : 'border-slate-200'
      }`}
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? '1. Product & Supplier Input Matrix'
              : '১. প্রোডাক্ট ও সাপ্লায়ার ইনপুট ডেটা'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === 'EXECUTIVE'
              ? isEn
                ? 'Click any cell to edit directly, or upload / drag-and-drop a CSV/Excel file.'
                : 'সরাসরি সেলে ক্লিক করে এডিট করুন অথবা CSV/Excel ফাইল আপলোড / ড্র্যাগ-অ্যান্ড-ড্রপ করুন।'
              : isEn
                ? 'Edit lead time, supply cap, and demand, or upload CSV/Excel.'
                : 'লিড-টাইম, সরবরাহ সীমা ও চাহিদা সম্পাদনা করুন বা CSV/Excel আপলোড করুন।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search product or supplier...'
                  : 'পণ্য বা সাপ্লায়ার খুঁজুন...'
              }
              className="h-9 pl-8 pr-3 w-44 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
            />
          </div>

          <label
            className={`h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              busyAction === 'table' ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <input
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              disabled={busyAction === 'table'}
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
            <Upload className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'table'
                ? isEn
                  ? 'Uploading...'
                  : 'আপলোড হচ্ছে...'
                : isEn
                  ? 'Upload CSV / Excel'
                  : 'CSV / Excel আপলোড'}
            </span>
          </label>

          <button
            type="button"
            onClick={onDownloadSampleCsv}
            className="h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isEn ? 'Sample CSV' : 'স্যাম্পল CSV'}</span>
          </button>

          <button
            type="button"
            onClick={addRow}
            className="h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEn ? 'Add Row' : 'সারি যোগ করুন'}</span>
          </button>

          <button
            type="button"
            disabled={optimizing}
            onClick={onRunOptimize}
            className={`h-9 px-3.5 flex items-center gap-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              dirty
                ? 'bg-teal-700 hover:bg-teal-800 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            } disabled:opacity-60`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {optimizing
                ? isEn
                  ? 'Optimizing...'
                  : 'গণনা চলছে...'
                : isEn
                  ? 'Optimize Plan'
                  : 'অপ্টিমাইজ করুন'}
            </span>
          </button>
        </div>
      </div>

      {role === 'OPERATIONS' && (
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>
            {isEn
              ? 'Security policy hides Unit Cost and Selling Price columns for the Operations role.'
              : 'নিরাপত্তা নীতি অনুযায়ী Unit Cost এবং Selling Price কলাম Operations রোলের জন্য গোপন রাখা হয়েছে।'}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-2.5 px-4 whitespace-nowrap">Product</th>
              <th className="py-2.5 px-4 whitespace-nowrap">Supplier</th>
              {role === 'EXECUTIVE' && (
                <>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Unit Cost (৳)
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Selling Price (৳)
                  </th>
                </>
              )}
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                Lead Time (Days)
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                Max Supply
              </th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">
                Forecast Demand
              </th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap w-12">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={role === 'EXECUTIVE' ? 8 : 6}
                  className="py-8 text-center text-sm text-slate-500"
                >
                  {isEn
                    ? 'No rows match your search. Add a row or clear the filter.'
                    : 'কোনো সারি পাওয়া যায়নি। নতুন সারি যোগ করুন অথবা সার্চ ফিল্টার পরিবর্তন করুন।'}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const execRow = row as SupplyRow;
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-1.5 px-3 min-w-[160px]">
                      <input
                        type="text"
                        value={row.Product}
                        onChange={(e) =>
                          updateField(row.id, 'Product', e.target.value)
                        }
                        className="w-full h-8 px-2 text-xs sm:text-sm text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-3 min-w-[140px]">
                      <input
                        type="text"
                        value={row.Supplier}
                        onChange={(e) =>
                          updateField(row.id, 'Supplier', e.target.value)
                        }
                        className="w-full h-8 px-2 text-xs sm:text-sm text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>

                    {role === 'EXECUTIVE' && (
                      <>
                        <td className="py-1.5 px-2 w-28">
                          <input
                            type="number"
                            min={0}
                            value={execRow.Unit_Cost ?? 0}
                            onChange={(e) =>
                              updateField(row.id, 'Unit_Cost', e.target.value)
                            }
                            className="w-full h-8 px-2 text-xs sm:text-sm font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2 w-28">
                          <input
                            type="number"
                            min={0}
                            value={execRow.Selling_Price ?? 0}
                            onChange={(e) =>
                              updateField(
                                row.id,
                                'Selling_Price',
                                e.target.value
                              )
                            }
                            className="w-full h-8 px-2 text-xs sm:text-sm font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                          />
                        </td>
                      </>
                    )}

                    <td className="py-1.5 px-2 w-28">
                      <input
                        type="number"
                        min={0}
                        value={row.Lead_Time_Days}
                        onChange={(e) =>
                          updateField(row.id, 'Lead_Time_Days', e.target.value)
                        }
                        className="w-full h-8 px-2 text-xs sm:text-sm font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2 w-28">
                      <input
                        type="number"
                        min={0}
                        value={row.Max_Supply}
                        onChange={(e) =>
                          updateField(row.id, 'Max_Supply', e.target.value)
                        }
                        className="w-full h-8 px-2 text-xs sm:text-sm font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2 w-32">
                      <input
                        type="number"
                        min={0}
                        value={row.Forecast_Demand}
                        onChange={(e) =>
                          updateField(row.id, 'Forecast_Demand', e.target.value)
                        }
                        className="w-full h-8 px-2 text-xs sm:text-sm font-mono tabular-nums text-right text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-teal-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        aria-label={`Delete ${row.Product}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
