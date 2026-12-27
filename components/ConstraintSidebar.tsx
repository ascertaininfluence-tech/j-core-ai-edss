'use client';

import { useRef, useState } from 'react';
import {
  Download,
  FileText,
  Lock,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  OptimizationConstraints,
  PolicyDocumentSummary,
  UserRole,
} from '@/lib/types';

interface ConstraintSidebarProps {
  role: UserRole;
  uiLang: 'bn' | 'en';
  onChangeUiLang: (lang: 'bn' | 'en') => void;
  constraints: OptimizationConstraints;
  documents: PolicyDocumentSummary[];
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onConstraintsChange: (next: OptimizationConstraints) => void;
  onUploadTable: (file: File) => Promise<void>;
  onDownloadSampleCsv: () => void;
  onResetWorkspace: () => Promise<void>;
  onUploadPdfs: (files: FileList) => Promise<void>;
  onDeletePdf: (docId: string) => Promise<void>;
  busyAction: string | null;
}

export default function ConstraintSidebar({
  role,
  uiLang,
  onChangeUiLang,
  constraints,
  documents,
  isOpenMobile,
  onCloseMobile,
  onConstraintsChange,
  onUploadTable,
  onDownloadSampleCsv,
  onResetWorkspace,
  onUploadPdfs,
  onDeletePdf,
  busyAction,
}: ConstraintSidebarProps) {
  const tableInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const isEn = uiLang === 'en';

  async function handleTableSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setLocalError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onUploadTable(file);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Table upload failed.'
            : 'টেবিল আপলোড ব্যর্থ হয়েছে।'
      );
    } finally {
      e.target.value = '';
    }
  }

  async function handlePdfSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setLocalError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      await onUploadPdfs(files);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'PDF upload failed.'
            : 'PDF আপলোড ব্যর্থ হয়েছে।'
      );
    } finally {
      e.target.value = '';
    }
  }

  const sidebarBody = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[300px] overflow-y-auto">
      <div className="p-5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            {isEn ? 'System Control & Data' : 'নিয়ন্ত্রণ ও ডেটা প্যানেল'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Lorance Soft Work Corporation · Jobayer&apos;s Lab
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-6">
        {/* System Settings: Interface & AI Language */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 tracking-wide">
            <Settings className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <h3>{isEn ? 'System Settings' : 'সিস্টেম সেটিংস'}</h3>
          </div>
          <p className="text-xs text-slate-500">
            {isEn
              ? 'Customize system interface & AI language'
              : 'সিস্টেমের ভাষা কাস্টমাইজ করুন (বাংলা / English)'}
          </p>
          <div
            role="group"
            aria-label="System Language Setting"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeUiLang('bn')}
              className={`h-8 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                uiLang === 'bn'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাংলা (BN)
            </button>
            <button
              type="button"
              onClick={() => onChangeUiLang('en')}
              className={`h-8 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                uiLang === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English (EN)
            </button>
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* Section 1: Operational & Financial Constraints */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 tracking-wide">
            {isEn
              ? '1. Operational & Financial Limits'
              : '১. অপারেশনাল ও আর্থিক সীমা'}
          </h3>

          <div>
            <label
              htmlFor="warehouse-cap"
              className="block text-xs font-medium text-slate-700"
            >
              {isEn
                ? 'Max Warehouse Capacity (Units)'
                : 'গুদামের সর্বোচ্চ ধারণক্ষমতা (পিস)'}
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onConstraintsChange({
                    ...constraints,
                    warehouseCapacity: Math.max(
                      0,
                      constraints.warehouseCapacity - 100
                    ),
                  })
                }
                className="h-9 w-9 shrink-0 flex items-center justify-center text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
              >
                -
              </button>
              <input
                id="warehouse-cap"
                type="number"
                min={0}
                step={100}
                value={constraints.warehouseCapacity}
                onChange={(e) =>
                  onConstraintsChange({
                    ...constraints,
                    warehouseCapacity: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-9 px-2.5 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={() =>
                  onConstraintsChange({
                    ...constraints,
                    warehouseCapacity: constraints.warehouseCapacity + 100,
                  })
                }
                className="h-9 w-9 shrink-0 flex items-center justify-center text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="delay-penalty"
                className="font-medium text-slate-700"
              >
                {isEn
                  ? 'Lead-Time Delay Risk (৳/day)'
                  : 'ডেলিভারি দেরির ঝুঁকি খরচ (৳/দিন)'}
              </label>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                ৳ {constraints.delayPenalty.toFixed(1)}
              </span>
            </div>
            <input
              id="delay-penalty"
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={constraints.delayPenalty}
              onChange={(e) =>
                onConstraintsChange({
                  ...constraints,
                  delayPenalty: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-teal-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400">
              <span>0.0</span>
              <span>2.5</span>
              <span>5.0</span>
            </div>
          </div>

          {role === 'EXECUTIVE' ? (
            <div>
              <label
                htmlFor="total-budget"
                className="block text-xs font-medium text-slate-700"
              >
                {isEn
                  ? 'Max Cash Procurement Budget (৳)'
                  : 'সর্বোচ্চ ক্রয় বাজেট / Cash Limit (৳)'}
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onConstraintsChange({
                      ...constraints,
                      totalBudget: Math.max(0, constraints.totalBudget - 25000),
                    })
                  }
                  className="h-9 w-9 shrink-0 flex items-center justify-center text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                >
                  -
                </button>
                <input
                  id="total-budget"
                  type="number"
                  min={0}
                  step={25000}
                  value={constraints.totalBudget}
                  onChange={(e) =>
                    onConstraintsChange({
                      ...constraints,
                      totalBudget: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-2.5 text-sm font-mono tabular-nums text-right bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={() =>
                    onConstraintsChange({
                      ...constraints,
                      totalBudget: constraints.totalBudget + 25000,
                    })
                  }
                  className="h-9 w-9 shrink-0 flex items-center justify-center text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                {isEn
                  ? 'Cash budget limit is restricted to Executive access.'
                  : 'আর্থিক বাজেট সীমা শুধুমাত্র Executive রোল দেখতে ও বদলাতে পারবেন।'}
              </span>
            </div>
          )}
        </section>

        <hr className="border-slate-200" />

        {/* Section 2: Enterprise Data Upload */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-900 tracking-wide">
            {isEn ? '2. Enterprise Data Upload' : '২. এন্টারপ্রাইজ ডেটা আপলোড'}
          </h3>

          <label
            className={`w-full h-10 px-3 flex items-center justify-center gap-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              busyAction === 'table' ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <input
              ref={tableInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              disabled={busyAction === 'table'}
              onChange={handleTableSelect}
              className="sr-only"
            />
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>
              {busyAction === 'table'
                ? isEn
                  ? 'Reading file...'
                  : 'ফাইল পড়া হচ্ছে...'
                : isEn
                  ? 'Upload CSV / Excel'
                  : 'CSV / Excel আপলোড করুন'}
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDownloadSampleCsv}
              className="h-9 px-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Sample CSV' : 'স্যাম্পল CSV'}</span>
            </button>
            <button
              type="button"
              disabled={busyAction === 'reset'}
              onClick={() => void onResetWorkspace()}
              className="h-9 px-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Default Data' : 'ডিফল্ট ডেটা'}</span>
            </button>
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* Section 3: PDF Policy / Contract RAG */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-wide">
              {isEn
                ? '3. Company Policies (PDF)'
                : '৩. কোম্পানি পলিসি / চুক্তি (PDF)'}
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {documents.length} {isEn ? 'files' : 'ফাইল'}
            </span>
          </div>

          <label
            className={`w-full h-10 px-3 flex items-center justify-center gap-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              busyAction === 'pdf' ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              disabled={busyAction === 'pdf'}
              onChange={handlePdfSelect}
              className="sr-only"
            />
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>
              {busyAction === 'pdf'
                ? isEn
                  ? 'Indexing...'
                  : 'ইনডেক্সিং চলছে...'
                : isEn
                  ? 'Add PDF Documents'
                  : 'PDF ডকুমেন্ট যুক্ত করুন'}
            </span>
          </label>

          {documents.length === 0 ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              {isEn
                ? 'Upload supplier contracts, credit terms, or policy PDFs so the AI Copilot can reference them directly.'
                : 'সাপ্লায়ার চুক্তি, ক্রেডিট শর্ত বা পলিসি PDF আপলোড করলে AI উপদেষ্টা সেগুলো থেকে সরাসরি রেফারেন্স নেবে।'}
            </p>
          ) : (
            <ul className="space-y-2">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">
                      {doc.fileName}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      {doc.chunkCount} chunks ·{' '}
                      {doc.indexingMode === 'vector'
                        ? 'Vector RAG'
                        : 'Lexical RAG'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeletePdf(doc.id)}
                    aria-label={`Remove ${doc.fileName}`}
                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {localError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {localError}
            </p>
          )}
        </section>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
