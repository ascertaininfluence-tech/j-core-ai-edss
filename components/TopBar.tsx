'use client';

import { LogOut, Menu } from 'lucide-react';
import BrandLogo from './BrandLogo';
import type { UserProfile } from '@/lib/types';

export type WorkspaceTab =
  | 'core'
  | 'po'
  | 'scenarios'
  | 'risk'
  | 'alerts'
  | 'about';

interface TopBarProps {
  user: UserProfile;
  uiLang: 'bn' | 'en';
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onToggleSidebar: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; labelEn: string; labelBn: string }> = [
  { id: 'core', labelEn: 'Core & AI', labelBn: 'কোর ও AI' },
  { id: 'po', labelEn: 'Auto-PO', labelBn: 'Auto-PO' },
  { id: 'scenarios', labelEn: 'Scenarios', labelBn: 'সিনারিও' },
  { id: 'risk', labelEn: 'FX & Churn', labelBn: 'FX ও ঝুঁকি' },
  { id: 'alerts', labelEn: 'Alerts & Audit', labelBn: 'অ্যালার্ট ও অডিট' },
];

export default function TopBar({
  user,
  uiLang,
  activeTab,
  onSelectTab,
  onToggleSidebar,
  onLogout,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line brand title */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle system settings and constraints sidebar"
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('core')}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0"
        >
          <BrandLogo
            variant="emblem"
            className="w-9 h-9 rounded-lg border border-slate-200 shrink-0"
            priority
          />
          <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-teal-800 transition-colors whitespace-nowrap shrink-0">
            J-Core AI EDSS
          </span>
        </button>
      </div>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Workspace sections"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                isActive
                  ? 'text-teal-800 border-teal-700'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {uiLang === 'en' ? item.labelEn : item.labelBn}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Unboxed user metadata + single primary action */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap shrink-0">
          <span className="font-medium text-slate-800 truncate max-w-[200px]">
            {user.name}
          </span>
          <span aria-hidden="true">·</span>
          <span>{user.role}</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="h-9 px-3.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{uiLang === 'en' ? 'Logout' : 'লগআউট'}</span>
        </button>
      </div>
    </header>
  );
}
