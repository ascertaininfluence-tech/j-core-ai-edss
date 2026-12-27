'use client';

import {
  Building2,
  Cpu,
  FileSpreadsheet,
  Globe,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import BrandLogo from './BrandLogo';

interface AboutSectionProps {
  uiLang: 'bn' | 'en';
}

export default function AboutSection({ uiLang }: AboutSectionProps) {
  const isEn = uiLang === 'en';

  return (
    <section
      id="about-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-6 py-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50/70">
        <BrandLogo
          variant="emblem"
          className="w-14 h-14 rounded-xl border border-slate-200 shrink-0"
        />
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            J-Core AI EDSS
          </h2>
          <p className="text-sm font-medium text-teal-800 mt-0.5">
            Intelligent Decisions, The Core of Smart Enterprise Decisions.
          </p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="max-w-3xl space-y-3 text-sm text-slate-600 leading-relaxed">
          {isEn ? (
            <>
              <p>
                <strong className="text-slate-900">
                  J-Core AI EDSS (Jubayer Core AI Enterprise Decision Support System)
                </strong>{' '}
                is a modern, role-secured enterprise decision support platform engineered by{' '}
                <strong className="text-slate-800">Jobayer&apos;s Lab</strong> under{' '}
                <strong className="text-slate-800">Lorance Soft Work Corporation</strong>.
              </p>
              <p>
                It unifies Simplex Linear Programming procurement optimization, Boardroom What-If budget scenarios, FX risk and customer churn intelligence, automated corporate Purchase Order (Auto-PO) PDF generation, executive Telegram alerts, immutable decision audit trails, and PDF Vector RAG + Gemini AI Copilot in one secure workspace.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong className="text-slate-900">
                  J-Core AI EDSS (Jubayer Core AI Enterprise Decision Support System)
                </strong>{' '}
                হলো একটি আধুনিক ও সুরক্ষিত এন্টারপ্রাইজ ডিসিশন সাপোর্ট প্ল্যাটফর্ম, যা{' '}
                <strong className="text-slate-800">Lorance Soft Work Corporation</strong>-এর অধীনে এবং{' '}
                <strong className="text-slate-800">Jobayer&apos;s Lab</strong>-এর তত্ত্বাবধানে নির্মিত হয়েছে।
              </p>
              <p>
                এটি সাপ্লাই চেইন অপ্টিমাইজেশন (Simplex Linear Programming), ক্যাশ-ফ্লো ও বাজেট কৌশল তুলনা (Boardroom What-If Matrix), বৈদেশিক মুদ্রা (FX) ও স্টক ঝুঁকি বিশ্লেষণ, অটোমেটেড পারচেজ অর্ডার (Auto-PO PDF), টেলিগ্রাম এক্সিকিউটিভ অ্যালার্ট, অপরিবর্তনীয় অডিট ট্রেইল এবং কোম্পানি পলিসি ভিত্তিক PDF Vector RAG + Gemini AI Copilot-কে একক নিরাপদ সিস্টেমে একত্রিত করে।
              </p>
            </>
          )}
        </div>

        {/* System Governance & Credits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building2 className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Organization</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Lorance Soft Work Corporation
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Enterprise Software &amp; AI Governance
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Cpu className="w-4 h-4 text-teal-700 shrink-0" />
              <span>R&amp;D Wing</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Jobayer&apos;s Lab
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Applied Operations Research &amp; AI Systems
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <UserCheck className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Lead Developer &amp; System Architect</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              MD. ABDULLAH AL JUBAYER
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              CEO / Lead Architect
            </p>
          </div>
        </div>

        {/* Core Architecture Highlights */}
        <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs text-slate-600">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">
                Strict Server-Side RBAC
              </p>
              <p className="mt-1 leading-relaxed">
                {isEn
                  ? 'Complete server-side financial data isolation and audit trails between Executive and Operations roles.'
                  : 'Executive এবং Operations রোলের জন্য সম্পূর্ণ সার্ভার-স্তরের আর্থিক ডেটা আইসোলেশন ও অডিট ট্রেইল।'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">
                Simplex LP &amp; Auto-PO PDF
              </p>
              <p className="mt-1 leading-relaxed">
                {isEn
                  ? 'Profit-maximizing order matrix within budget & warehouse constraints plus corporate A4 Purchase Order PDFs.'
                  : 'বাজেট ও গুদাম সীমার মধ্যে সর্বোচ্চ মুনাফার অর্ডার ম্যাট্রিক্স ও কর্পোরেট A4 পারচেজ অর্ডার PDF তৈরি।'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Globe className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">
                FX Risk, Churn &amp; Policy RAG
              </p>
              <p className="mt-1 leading-relaxed">
                {isEn
                  ? 'USD/BDT + LC charge modeling, dead-stock & churn alerts, and PDF Vector RAG advisory.'
                  : 'USD/BDT + LC চার্জ সিমুলেশন, ডেড-স্টক ও কাস্টমার চার্ণ সতর্কতা এবং PDF ভেক্টর RAG উপদেষ্টা।'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
