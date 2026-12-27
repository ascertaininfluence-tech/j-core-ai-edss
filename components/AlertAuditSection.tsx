'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  AuditLogEntry,
  OptimizationResult,
  UserProfile,
} from '@/lib/types';

interface AlertAuditSectionProps {
  user: UserProfile;
  uiLang: 'bn' | 'en';
  token: string;
  optimization: OptimizationResult | null;
  auditLogs: AuditLogEntry[];
  telegramConfig: {
    configured: boolean;
    hasDefaultChatId: boolean;
  };
  onAuditLogsUpdated: (logs: AuditLogEntry[]) => void;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export default function AlertAuditSection({
  user,
  uiLang,
  token,
  optimization,
  auditLogs,
  telegramConfig,
  onAuditLogsUpdated,
}: AlertAuditSectionProps) {
  const isEn = uiLang === 'en';
  const [chatId, setChatId] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [sendingTg, setSendingTg] = useState(false);
  const [approving, setApproving] = useState(false);
  const [tgFeedback, setTgFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [auditFeedback, setAuditFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const execMetrics =
    optimization && optimization.feasible && optimization.role === 'EXECUTIVE'
      ? optimization.metrics
      : null;

  const defaultMessagePreview = execMetrics
    ? [
        '📊 *AI-EDSS দৈনিক এক্সিকিউটিভ রিপোর্ট*',
        `👤 অনুমোদনকারী: ${user.name}`,
        `📦 মোট অর্ডার: ${execMetrics.totalUnits.toLocaleString('en-US')} পিস`,
        `💰 মোট বিনিয়োগ (Cash): ৳${execMetrics.totalSpent.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
        `📈 সম্ভাব্য নিট মুনাফা: ৳${execMetrics.totalProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
        customNote.trim() ? `📝 নোট: ${customNote.trim()}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    : 'অপ্টিমাইজেশন ফলাফল তৈরি হলে রিপোর্ট প্রিভিউ দেখা যাবে।';

  async function handleSendTelegram(e: React.FormEvent) {
    e.preventDefault();
    setTgFeedback(null);
    setSendingTg(true);
    try {
      const res = await fetch('/api/alerts/telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          chatId: chatId.trim(),
          message: defaultMessagePreview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTgFeedback({
          type: 'error',
          text: data?.error || 'মেসেজ পাঠানো যায়নি।',
        });
        return;
      }
      if (Array.isArray(data.auditLogs)) {
        onAuditLogsUpdated(data.auditLogs);
      }
      setTgFeedback({
        type: 'success',
        text: 'সিইও-র মোবাইলে সফলভাবে রিপোর্ট পাঠানো হয়েছে!',
      });
    } catch {
      setTgFeedback({
        type: 'error',
        text: 'নেটওয়ার্ক ত্রুটির কারণে টেলিগ্রাম রিপোর্ট পাঠানো যায়নি।',
      });
    } finally {
      setSendingTg(false);
    }
  }

  async function handleApprovePlan() {
    setAuditFeedback(null);
    setApproving(true);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setAuditFeedback({
          type: 'error',
          text: data?.error || 'সিদ্ধান্ত অনুমোদন করা যায়নি।',
        });
        return;
      }
      onAuditLogsUpdated(data.auditLogs ?? []);
      setAuditFeedback({
        type: 'success',
        text: 'সিদ্ধান্তটি অডিট লগে সংরক্ষিত হয়েছে!',
      });
    } catch {
      setAuditFeedback({
        type: 'error',
        text: 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।',
      });
    } finally {
      setApproving(false);
    }
  }

  function handleDownloadAuditCsv() {
    const header = 'Timestamp,User,Role,Action';
    const lines = auditLogs.map((entry) =>
      [
        escapeCsvCell(entry.timestamp),
        escapeCsvCell(entry.user),
        escapeCsvCell(entry.role),
        escapeCsvCell(entry.action),
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'enterprise_audit_log.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <section
      id="audit-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEn
              ? 'Executive Mobile Alerts & Decision Audit Trail'
              : 'এক্সিকিউটিভ মোবাইল অ্যালার্ট ও অডিট ট্রেইল'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEn
              ? 'Dispatch executive Telegram briefings and record immutable server-verified decision logs.'
              : 'Telegram-এ তাৎক্ষণিক এক্সিকিউটিভ রিপোর্ট পাঠানো এবং অনুমোদিত সিদ্ধান্তের অপরিবর্তনীয় অডিট লগ সংরক্ষণ'}
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {auditLogs.length} {isEn ? 'records' : 'রেকর্ড'}
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Telegram Executive Alert */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl p-5 flex flex-col justify-between bg-slate-50/50">
          {user.role !== 'EXECUTIVE' ? (
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-slate-900">
                  {isEn
                    ? 'Executive Telegram Dispatch (Restricted)'
                    : 'এক্সিকিউটিভ টেলিগ্রাম রিপোর্ট (সংরক্ষিত)'}
                </h3>
                <p className="mt-1 leading-relaxed">
                  {isEn
                    ? 'Per security policy, Telegram briefings containing cash spend and net profit are restricted to Executive access.'
                    : 'নিরাপত্তা নীতি অনুযায়ী ক্যাশ বিনিয়োগ ও নিট মুনাফা সম্বলিত টেলিগ্রাম অ্যালার্ট শুধুমাত্র Executive রোল পাঠাতে পারবেন।'}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendTelegram} className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {isEn
                    ? 'Send Executive Mobile Report (Telegram Bot)'
                    : 'সিইও-র মোবাইলে রিপোর্ট পাঠান (Telegram Bot)'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {telegramConfig.configured
                    ? isEn
                      ? 'Telegram Bot Token is configured on the server.'
                      : 'সার্ভারে Telegram Bot Token সংযুক্ত রয়েছে।'
                    : isEn
                      ? 'Configure TELEGRAM_BOT_TOKEN in Settings > Secrets on the server.'
                      : 'সার্ভারে TELEGRAM_BOT_TOKEN সেট করতে Settings > Secrets ব্যবহার করুন।'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="tg-chat-id"
                  className="block text-xs font-medium text-slate-700"
                >
                  CEO Telegram Chat ID{' '}
                  {telegramConfig.hasDefaultChatId
                    ? isEn
                      ? '(optional — default configured)'
                      : '(ঐচ্ছিক — ডিফল্ট সেট করা আছে)'
                    : ''}
                </label>
                <input
                  id="tg-chat-id"
                  type="text"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder={
                    telegramConfig.hasDefaultChatId
                      ? isEn
                        ? 'Default Chat ID will be used'
                        : 'ডিফল্ট Chat ID ব্যবহৃত হবে'
                      : isEn
                        ? 'e.g. 123456789'
                        : 'যেমন: 123456789'
                  }
                  className="mt-1.5 w-full h-9 px-3 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="tg-note"
                  className="block text-xs font-medium text-slate-700"
                >
                  {isEn ? 'Additional Note (optional)' : 'অতিরিক্ত মন্তব্য (ঐচ্ছিক)'}
                </label>
                <input
                  id="tg-note"
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. PO approval needed before 4 PM'
                      : 'যেমন: আজ বিকেলের মধ্যে PO অনুমোদন প্রয়োজন'
                  }
                  className="mt-1.5 w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 mb-1.5">
                  {isEn ? 'Message Preview:' : 'মেসেজ প্রিভিউ:'}
                </p>
                <pre className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {defaultMessagePreview}
                </pre>
              </div>

              {tgFeedback && (
                <div
                  role="status"
                  className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                    tgFeedback.type === 'success'
                      ? 'bg-teal-50 border-teal-200 text-teal-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {tgFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <span>{tgFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={sendingTg || !execMetrics}
                className="w-full h-10 px-4 flex items-center justify-center gap-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-55 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {sendingTg
                    ? isEn
                      ? 'Sending...'
                      : 'পাঠানো হচ্ছে...'
                    : isEn
                      ? 'Send Telegram Briefing'
                      : 'টেলিগ্রামে রিপোর্ট পাঠান'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Decision Audit Trail */}
        <div className="lg:col-span-7 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {isEn
                  ? 'System Audit Log (Decision Audit Trail)'
                  : 'সিস্টেম অডিট লগ (Decision Audit Trail)'}
              </h3>
              <p className="text-xs text-slate-500">
                {isEn
                  ? 'Server-verified record of every login, optimization, PO, and approval.'
                  : 'কে, কখন এবং কী সিদ্ধান্ত অনুমোদন করেছেন তার সার্ভার-ভেরিফাইড রেকর্ড'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={approving}
                onClick={() => void handleApprovePlan()}
                className="h-9 px-3 flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {approving
                    ? isEn
                      ? 'Saving...'
                      : 'সংরক্ষণ হচ্ছে...'
                    : isEn
                      ? 'Approve Order Plan'
                      : 'অর্ডার পরিকল্পনা অনুমোদন'}
                </span>
              </button>

              {auditLogs.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAuditCsv}
                  className="h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Download CSV' : 'CSV ডাউনলোড'}</span>
                </button>
              )}
            </div>
          </div>

          {auditFeedback && (
            <div
              role="status"
              className={`mx-4 mt-3 p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                auditFeedback.type === 'success'
                  ? 'bg-teal-50 border-teal-200 text-teal-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {auditFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{auditFeedback.text}</span>
            </div>
          )}

          <div className="flex-1 overflow-x-auto max-h-[340px] overflow-y-auto">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
                এখনো কোনো সিদ্ধান্ত অনুমোদিত বা লগ করা হয়নি। উপরে{' '}
                <strong>অর্ডার পরিকল্পনা অনুমোদন</strong> বাটনে ক্লিক করে প্রথম অডিট রেকর্ড তৈরি করুন।
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">
                      Timestamp
                    </th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">User</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Role</th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-2.5 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {log.user}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {log.role}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-800">
                        {log.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
