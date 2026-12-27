'use client';

import { useState } from 'react';
import { FileDown, Building2, Lock, AlertCircle } from 'lucide-react';
import type { OptimizationResult } from '@/lib/types';

interface AutoPoSectionProps {
  token: string;
  uiLang: 'bn' | 'en';
  result: OptimizationResult | null;
  onPoDownloaded?: () => void;
}

interface SupplierPoGroup {
  supplier: string;
  itemCount: number;
  totalUnits: number;
  totalValue?: number;
}

export default function AutoPoSection({
  token,
  uiLang,
  result,
  onPoDownloaded,
}: AutoPoSectionProps) {
  const [downloadingSupplier, setDownloadingSupplier] = useState<string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const isEn = uiLang === 'en';

  if (!result || !result.feasible) {
    return null;
  }

  const groupsMap = new Map<string, SupplierPoGroup>();

  if (result.role === 'EXECUTIVE') {
    for (const row of result.rows) {
      if (row.Optimal_Order <= 0) continue;
      const existing = groupsMap.get(row.Supplier);
      const lineValue = row.Optimal_Order * row.Unit_Cost;
      if (existing) {
        existing.itemCount += 1;
        existing.totalUnits += row.Optimal_Order;
        existing.totalValue = (existing.totalValue ?? 0) + lineValue;
      } else {
        groupsMap.set(row.Supplier, {
          supplier: row.Supplier,
          itemCount: 1,
          totalUnits: row.Optimal_Order,
          totalValue: lineValue,
        });
      }
    }
  } else {
    for (const row of result.rows) {
      if (row.Optimal_Order <= 0) continue;
      const existing = groupsMap.get(row.Supplier);
      if (existing) {
        existing.itemCount += 1;
        existing.totalUnits += row.Optimal_Order;
      } else {
        groupsMap.set(row.Supplier, {
          supplier: row.Supplier,
          itemCount: 1,
          totalUnits: row.Optimal_Order,
        });
      }
    }
  }

  const supplierGroups = Array.from(groupsMap.values());

  async function handleDownloadPo(supplier: string) {
    setError(null);
    setDownloadingSupplier(supplier);
    try {
      const res = await fetch('/api/po/pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ supplier }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'PO PDF ডাউনলোড করা যায়নি।');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `PO_${supplier.replace(/\s+/g, '_')}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onPoDownloaded?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'PO PDF তৈরি করতে ত্রুটি হয়েছে।'
      );
    } finally {
      setDownloadingSupplier(null);
    }
  }

  return (
    <section
      id="po-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? 'Automated Purchase Order (Auto-PO PDF)'
              : 'স্বয়ংক্রিয় পারচেজ অর্ডার (Auto-PO Generator)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {result.role === 'EXECUTIVE'
              ? isEn
                ? 'Download official corporate PO (PDF) documents for each active supplier.'
                : 'অনুমোদিত অর্ডারের ভিত্তিতে প্রতিটি সাপ্লায়ারের জন্য অফিশিয়াল PO (PDF) ডাউনলোড করুন।'
              : isEn
                ? 'Download supplier dispatch order PDFs for approved quantities.'
                : 'অনুমোদিত অর্ডার পরিমাণের ভিত্তিতে সাপ্লাই ডিসপ্যাচ অর্ডার (PDF) ডাউনলোড করুন।'}
          </p>
        </div>

        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {supplierGroups.length} {isEn ? 'suppliers' : 'সাপ্লায়ার'}
        </span>
      </div>

      {result.role === 'OPERATIONS' && (
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-600">
          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>
            {isEn
              ? 'Security policy redacts unit costs and total monetary amounts in Dispatch PDFs.'
              : 'নিরাপত্তা নীতি অনুযায়ী ডিসপ্যাচ পিডিএফ-এ ইউনিট মূল্য ও মোট আর্থিক পরিমাণ গোপন রাখা হয়েছে।'}
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mx-5 mt-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="p-5">
        {supplierGroups.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            {isEn
              ? 'No orders are currently approved.'
              : 'বর্তমানে কোনো অর্ডার অনুমোদিত নেই।'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {supplierGroups.map((group) => {
              const isBusy = downloadingSupplier === group.supplier;
              return (
                <div
                  key={group.supplier}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4 bg-slate-50/60"
                >
                  <div>
                    <div className="flex items-center gap-2 text-slate-900">
                      <Building2 className="w-4 h-4 text-teal-700 shrink-0" />
                      <h3 className="text-sm font-semibold truncate">
                        {group.supplier}
                      </h3>
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      <p className="font-mono tabular-nums">
                        {group.itemCount} {isEn ? 'items' : 'টি পণ্য'} ·{' '}
                        {group.totalUnits.toLocaleString('en-US')}{' '}
                        {isEn ? 'pcs' : 'পিস'}
                      </p>
                      {result.role === 'EXECUTIVE' &&
                        typeof group.totalValue === 'number' && (
                          <p className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                            {isEn ? 'Order Value:' : 'মোট অর্ডার মূল্য:'} ৳
                            {group.totalValue.toLocaleString('en-US', {
                              maximumFractionDigits: 0,
                            })}
                          </p>
                        )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDownloadPo(group.supplier)}
                    className="w-full h-10 px-3.5 flex items-center justify-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileDown className="w-4 h-4 shrink-0" />
                    <span>
                      {isBusy
                        ? isEn
                          ? 'Generating PDF...'
                          : 'PDF তৈরি হচ্ছে...'
                        : isEn
                          ? `Download ${group.supplier} PO`
                          : `${group.supplier} PO ডাউনলোড`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
