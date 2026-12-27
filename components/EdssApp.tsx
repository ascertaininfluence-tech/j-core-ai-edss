'use client';

import { useCallback, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  AlertCircle,
  Cpu,
  FileText,
  Scale,
  Globe,
  BellRing,
  Info,
} from 'lucide-react';
import AboutSection from './AboutSection';
import AlertAuditSection from './AlertAuditSection';
import AutoPoSection from './AutoPoSection';
import ConstraintSidebar from './ConstraintSidebar';
import DataEditorTable from './DataEditorTable';
import Footer from './Footer';
import GeminiAdvisor from './GeminiAdvisor';
import LoginScreen from './LoginScreen';
import OptimizationResults from './OptimizationResults';
import RiskChurnSection from './RiskChurnSection';
import ScenarioWhatIfSection from './ScenarioWhatIfSection';
import TopBar, { type WorkspaceTab } from './TopBar';
import {
  DEFAULT_CONSTRAINTS,
  DEFAULT_SUPPLY_ROWS,
  generateCsvContent,
} from '@/lib/default-data';
import type {
  AuditLogEntry,
  OperationsRow,
  OptimizationConstraints,
  OptimizationResult,
  PolicyDocumentSummary,
  ScenarioMatrixResult,
  SupplyRow,
  UserProfile,
} from '@/lib/types';

export default function EdssApp() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [rows, setRows] = useState<Array<SupplyRow | OperationsRow>>([]);
  const [constraints, setConstraints] =
    useState<OptimizationConstraints>(DEFAULT_CONSTRAINTS);
  const [optimization, setOptimization] = useState<OptimizationResult | null>(
    null
  );
  const [scenarios, setScenarios] = useState<ScenarioMatrixResult | null>(null);
  const [documents, setDocuments] = useState<PolicyDocumentSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [telegramConfig, setTelegramConfig] = useState({
    configured: false,
    hasDefaultChatId: false,
  });

  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [dirtyRows, setDirtyRows] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('core');
  const [uiLang, setUiLang] = useState<'bn' | 'en'>('bn');
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isEn = uiLang === 'en';

  const fetchWorkspace = useCallback(async (authToken: string) => {
    setLoadingWorkspace(true);
    try {
      const res = await fetch('/api/workspace', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        throw new Error('ওয়ার্কস্পেস লোড করতে ব্যর্থ হয়েছে।');
      }
      const data = await res.json();
      setRows(data.rows ?? []);
      setConstraints({
        warehouseCapacity:
          data.constraints?.warehouseCapacity ??
          DEFAULT_CONSTRAINTS.warehouseCapacity,
        delayPenalty:
          data.constraints?.delayPenalty ?? DEFAULT_CONSTRAINTS.delayPenalty,
        totalBudget:
          data.constraints?.totalBudget ?? DEFAULT_CONSTRAINTS.totalBudget,
      });
      setOptimization(data.optimization ?? null);
      setScenarios(data.scenarios ?? null);
      setDocuments(data.documents ?? []);
      setAuditLogs(data.auditLogs ?? []);
      setTelegramConfig(
        data.telegramConfig ?? { configured: false, hasDefaultChatId: false }
      );
      setDirtyRows(false);
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'ওয়ার্কস্পেস লোড করতে সমস্যা হয়েছে।',
      });
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  const runOptimize = useCallback(
    async (
      nextRows: Array<SupplyRow | OperationsRow>,
      nextConstraints: OptimizationConstraints
    ) => {
      if (!token) return;
      setOptimizing(true);
      try {
        const res = await fetch('/api/optimize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rows: nextRows,
            constraints: nextConstraints,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setNotice({
            type: 'error',
            text: data?.error || 'অপ্টিমাইজেশন ব্যর্থ হয়েছে।',
          });
          return;
        }
        setRows(data.rows);
        setConstraints((prev) => ({
          warehouseCapacity:
            data.constraints?.warehouseCapacity ?? prev.warehouseCapacity,
          delayPenalty: data.constraints?.delayPenalty ?? prev.delayPenalty,
          totalBudget: data.constraints?.totalBudget ?? prev.totalBudget,
        }));
        setOptimization(data.optimization);
        setScenarios(data.scenarios ?? null);
        setDirtyRows(false);
      } catch {
        setNotice({
          type: 'error',
          text: 'অপ্টিমাইজেশন সার্ভারে সংযোগ ব্যর্থ হয়েছে।',
        });
      } finally {
        setOptimizing(false);
      }
    },
    [token]
  );

  function handleConstraintsChange(next: OptimizationConstraints) {
    setConstraints(next);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      void runOptimize(rows, next);
    }, 320);
  }

  function handleRowsChange(nextRows: Array<SupplyRow | OperationsRow>) {
    setRows(nextRows);
    setDirtyRows(true);
  }

  async function handleUploadTable(file: File) {
    if (!token) return;
    setBusyAction('table');
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload-table', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
      }
      setRows(data.rows);
      setOptimization(data.optimization);
      setScenarios(data.scenarios ?? null);
      setDirtyRows(false);
      setNotice({
        type: 'success',
        text: isEn
          ? `Custom dataset (${data.fileName}) loaded and optimized.`
          : `কাস্টম ডেটা (${data.fileName}) সফলভাবে লোড ও অপ্টিমাইজ হয়েছে।`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'ফাইল আপলোড ব্যর্থ হয়েছে।';
      setNotice({ type: 'error', text: msg });
      throw err;
    } finally {
      setBusyAction(null);
    }
  }

  function handleDownloadSampleCsv() {
    const csv = generateCsvContent(DEFAULT_SUPPLY_ROWS);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'enterprise_edss_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleResetWorkspace() {
    if (!token) return;
    setBusyAction('reset');
    setNotice(null);
    try {
      const res = await fetch('/api/workspace', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'রিসেট করা যায়নি।');
      }
      setRows(data.rows);
      setConstraints((prev) => ({
        warehouseCapacity:
          data.constraints?.warehouseCapacity ??
          DEFAULT_CONSTRAINTS.warehouseCapacity,
        delayPenalty:
          data.constraints?.delayPenalty ?? DEFAULT_CONSTRAINTS.delayPenalty,
        totalBudget: data.constraints?.totalBudget ?? prev.totalBudget,
      }));
      setOptimization(data.optimization);
      setScenarios(data.scenarios ?? null);
      setDirtyRows(false);
      setNotice({
        type: 'success',
        text: isEn
          ? 'Default enterprise dataset reloaded.'
          : 'ডিফল্ট এন্টারপ্রাইজ ডেটাসেট পুনরায় লোড করা হয়েছে।',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'রিসেট ব্যর্থ হয়েছে।',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUploadPdfs(fileList: FileList) {
    if (!token) return;
    setBusyAction('pdf');
    setNotice(null);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((file) => {
        formData.append('files', file);
      });
      const res = await fetch('/api/pdf/parse', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'PDF প্রক্রিয়াকরণ ব্যর্থ হয়েছে।');
      }
      setDocuments(data.documents ?? []);
      setNotice({
        type: 'success',
        text: isEn
          ? `${data.added?.length ?? 1} PDF document(s) indexed into RAG.`
          : `${data.added?.length ?? 1}টি PDF ডকুমেন্ট RAG ইনডেক্সে যুক্ত হয়েছে।`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'PDF প্রক্রিয়াকরণ ব্যর্থ হয়েছে।';
      setNotice({ type: 'error', text: msg });
      throw err;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeletePdf(docId: string) {
    if (!token) return;
    const res = await fetch(`/api/pdf/parse?id=${encodeURIComponent(docId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setDocuments(data.documents ?? []);
    }
  }

  async function handleLogout() {
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setRows([]);
    setOptimization(null);
    setScenarios(null);
    setNotice(null);
  }

  function handleSelectTab(tab: WorkspaceTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (!token || !user) {
    return (
      <LoginScreen
        uiLang={uiLang}
        onChangeUiLang={setUiLang}
        onLoginSuccess={(nextToken, nextUser) => {
          setToken(nextToken);
          setUser(nextUser);
          setActiveTab('core');
          void fetchWorkspace(nextToken);
        }}
      />
    );
  }

  const WORKSPACE_TABS: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof Cpu;
  }> = [
    {
      id: 'core',
      label: isEn
        ? 'Core Optimization & AI Copilot'
        : 'কোর অপ্টিমাইজেশন ও AI Copilot',
      icon: Cpu,
    },
    {
      id: 'po',
      label: isEn ? 'Auto-PO (PDF)' : 'Auto-PO (PDF)',
      icon: FileText,
    },
    {
      id: 'scenarios',
      label: isEn ? 'Boardroom Scenarios' : 'বোর্ডরুম সিনারিও (What-If)',
      icon: Scale,
    },
    {
      id: 'risk',
      label: isEn ? 'FX Risk & Churn' : 'FX ঝুঁকি ও কাস্টমার চার্ণ',
      icon: Globe,
    },
    {
      id: 'alerts',
      label: isEn ? 'Mobile Alerts & Audit' : 'মোবাইল অ্যালার্ট ও অডিট',
      icon: BellRing,
    },
    {
      id: 'about',
      label: isEn ? 'About J-Core AI EDSS' : 'J-Core AI EDSS পরিচিতি',
      icon: Info,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TopBar
        user={user}
        uiLang={uiLang}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onToggleSidebar={() => setSidebarOpenMobile(true)}
        onLogout={() => void handleLogout()}
      />

      <div className="flex flex-1 min-h-0">
        <ConstraintSidebar
          role={user.role}
          uiLang={uiLang}
          onChangeUiLang={(lang) => {
            setUiLang(lang);
            setNotice({
              type: 'success',
              text:
                lang === 'en'
                  ? 'System Settings updated: Interface & AI language set to English.'
                  : 'সিস্টেম সেটিংস আপডেট হয়েছে: সিস্টেমের ভাষা বাংলায় পরিবর্তন করা হয়েছে।',
            });
          }}
          constraints={constraints}
          documents={documents}
          isOpenMobile={sidebarOpenMobile}
          onCloseMobile={() => setSidebarOpenMobile(false)}
          onConstraintsChange={handleConstraintsChange}
          onUploadTable={handleUploadTable}
          onDownloadSampleCsv={handleDownloadSampleCsv}
          onResetWorkspace={handleResetWorkspace}
          onUploadPdfs={handleUploadPdfs}
          onDeletePdf={handleDeletePdf}
          busyAction={busyAction}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
          <motion.div
            id="overview-section"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="max-w-6xl w-full mx-auto space-y-6"
          >
            {/* Workspace Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  {isEn
                    ? 'J-Core AI EDSS — Enterprise Decision Workspace'
                    : 'J-Core AI EDSS — এন্টারপ্রাইজ ডিসিশন ওয়ার্কস্পেস'}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {user.name} · Security Clearance: {user.role}
                </p>
              </div>
              {dirtyRows && (
                <p className="text-xs font-medium text-amber-700">
                  {isEn
                    ? 'Unsaved table edits — click Optimize Plan to refresh.'
                    : 'টেবিলে অসংরক্ষিত পরিবর্তন রয়েছে — ফলাফল আপডেট করতে "অপ্টিমাইজ করুন" চাপুন।'}
                </p>
              )}
            </div>

            {notice && (
              <div
                role="status"
                className={`border rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                  notice.type === 'success'
                    ? 'bg-teal-50 border-teal-200 text-teal-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {notice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{notice.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer shrink-0"
                >
                  {isEn ? 'Dismiss' : 'বন্ধ করুন'}
                </button>
              </div>
            )}

            {/* 6-Tab Module Switcher */}
            <div
              role="tablist"
              aria-label="J-Core AI EDSS Modules"
              className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl overflow-x-auto"
            >
              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                      isActive
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Module Content */}
            {activeTab === 'core' && (
              <div className="space-y-6">
                <DataEditorTable
                  role={user.role}
                  uiLang={uiLang}
                  rows={rows}
                  dirty={dirtyRows}
                  optimizing={optimizing}
                  busyAction={busyAction}
                  onRowsChange={handleRowsChange}
                  onRunOptimize={() => void runOptimize(rows, constraints)}
                  onUploadTable={handleUploadTable}
                  onDownloadSampleCsv={handleDownloadSampleCsv}
                />

                <OptimizationResults
                  result={optimization}
                  loading={loadingWorkspace}
                  uiLang={uiLang}
                />

                <GeminiAdvisor
                  key={uiLang}
                  user={user}
                  token={token}
                  uiLang={uiLang}
                  documents={documents}
                  busyAction={busyAction}
                  onUploadPdfs={handleUploadPdfs}
                  onDeletePdf={handleDeletePdf}
                />
              </div>
            )}

            {activeTab === 'po' && (
              <AutoPoSection
                token={token}
                uiLang={uiLang}
                result={optimization}
                onPoDownloaded={() => {
                  void fetch('/api/audit', {
                    headers: { Authorization: `Bearer ${token}` },
                  })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((d) => {
                      if (d?.auditLogs) setAuditLogs(d.auditLogs);
                    })
                    .catch(() => {});
                }}
              />
            )}

            {activeTab === 'scenarios' && (
              <ScenarioWhatIfSection
                scenarios={scenarios}
                uiLang={uiLang}
                onApplyScenario={(budgetLimit, delayPenalty) => {
                  const next = {
                    ...constraints,
                    totalBudget: budgetLimit,
                    delayPenalty,
                  };
                  setConstraints(next);
                  void runOptimize(rows, next);
                  setNotice({
                    type: 'success',
                    text: isEn
                      ? `Applied scenario budget (৳${budgetLimit.toLocaleString('en-US')}) and delay penalty (৳${delayPenalty.toFixed(2)}/day).`
                      : `নির্বাচিত কৌশল অনুযায়ী বাজেট (৳${budgetLimit.toLocaleString('en-US')}) এবং ঝুঁকি খরচ (৳${delayPenalty.toFixed(2)}/দিন) প্রয়োগ করা হয়েছে।`,
                  });
                }}
              />
            )}

            {activeTab === 'risk' && (
              <RiskChurnSection role={user.role} uiLang={uiLang} rows={rows} />
            )}

            {activeTab === 'alerts' && (
              <AlertAuditSection
                user={user}
                uiLang={uiLang}
                token={token}
                optimization={optimization}
                auditLogs={auditLogs}
                telegramConfig={telegramConfig}
                onAuditLogsUpdated={setAuditLogs}
              />
            )}

            {activeTab === 'about' && <AboutSection uiLang={uiLang} />}
          </motion.div>
        </main>
      </div>

      <Footer />
    </div>
  );
}
