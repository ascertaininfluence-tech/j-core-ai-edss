'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Eye,
  EyeOff,
  Lock,
  BrainCircuit,
  ArrowRight,
  AlertCircle,
  Settings,
} from 'lucide-react';
import Footer from './Footer';
import BrandLogo from './BrandLogo';
import type { UserProfile } from '@/lib/types';

interface LoginScreenProps {
  uiLang: 'bn' | 'en';
  onChangeUiLang: (lang: 'bn' | 'en') => void;
  onLoginSuccess: (token: string, user: UserProfile) => void;
}

export default function LoginScreen({
  uiLang,
  onChangeUiLang,
  onLoginSuccess,
}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEn = uiLang === 'en';

  async function submitLogin(u: string, p: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data?.error || (isEn ? 'Authentication failed.' : 'লগইন ব্যর্থ হয়েছে।')
        );
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch {
      setError(
        isEn
          ? 'Could not connect to server.'
          : 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitLogin(username, password);
  }

  function fillDemo(u: string, p: string) {
    setUsername(u);
    setPassword(p);
    setError(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <div className="flex-1 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          {/* Left column: J-Core AI EDSS Brand Brief & System Governance */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8 lg:p-10">
            <div>
              <div className="flex items-center gap-2.5 text-sm font-medium text-teal-700">
                <BrainCircuit className="w-4 h-4 shrink-0" />
                <span>Lorance Soft Work Corporation · Jobayer&apos;s Lab</span>
              </div>

              <h1 className="sr-only">
                J-Core AI EDSS — Enterprise Decision Support System
              </h1>
              <BrandLogo
                variant="full"
                className="mt-4 w-full max-w-[340px]"
                priority
              />
              <p className="mt-2.5 text-sm font-semibold text-teal-800">
                Intelligent Decisions, The Core of Smart Enterprise Decisions.
              </p>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {isEn
                  ? 'Secure Enterprise Decision Support System for supply chain optimization, boardroom What-If budget modeling, FX risk simulation, Auto-PO PDF generation, and PDF Policy RAG analysis.'
                  : 'সাপ্লাই চেইন অপ্টিমাইজেশন, বোর্ডরুম What-If বাজেট বিশ্লেষণ, FX ঝুঁকি সিমুলেশন, Auto-PO PDF ও কোম্পানি পলিসি (PDF RAG) বিশ্লেষণের জন্য নিরাপদ এন্টারপ্রাইজ ডিসিশন সাপোর্ট সিস্টেম।'}
              </p>

              {/* System Governance & Credits */}
              <div className="mt-6 border-t border-slate-200 pt-5 space-y-2 text-xs sm:text-sm text-slate-600">
                <p className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  System Governance &amp; Credits
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-1">
                  <p>
                    <span className="text-slate-500">Organization:</span>{' '}
                    <strong className="text-slate-900">
                      Lorance Soft Work Corporation
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500">R&amp;D Wing:</span>{' '}
                    <strong className="text-slate-900">Jobayer&apos;s Lab</strong>
                  </p>
                  <p className="sm:col-span-2">
                    <span className="text-slate-500">
                      Lead Developer &amp; System Architect:
                    </span>{' '}
                    <strong className="text-slate-900">
                      MD. ABDULLAH AL JUBAYER
                    </strong>
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Executive Role (CEO)
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'Full access to unit costs, selling prices, cash budget limits (৳), net profit, FX simulation, and ROI analytics.'
                      : 'সম্পূর্ণ ক্রয়মূল্য, বিক্রয়মূল্য, ক্যাশ বাজেট সীমা (৳), নিট মুনাফা, FX ঝুঁকি ও ROI বিশ্লেষণের পূর্ণ অ্যাক্সেস।'}
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Operations Role (Manager)
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {isEn
                      ? 'Access to order quantities, lead times, supply caps, and warehouse capacity; financial pricing stays isolated on the server.'
                      : 'অর্ডার পরিমাণ, লিড-টাইম, সরবরাহ সীমা ও গুদাম ব্যবহারের অ্যাক্সেস; আর্থিক তথ্য সার্ভার থেকে গোপন থাকে।'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>Simplex LP Engine</span>
              <span aria-hidden="true">·</span>
              <span>Auto-PO PDF</span>
              <span aria-hidden="true">·</span>
              <span>PDF Vector RAG</span>
              <span aria-hidden="true">·</span>
              <span>Gemini AI Copilot</span>
            </div>
          </div>

          {/* Right column: Corporate Secure Sign-in form + System Language Setting */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-900">
                  <Lock className="w-5 h-5 text-teal-700 shrink-0" />
                  <h2 className="text-xl font-semibold">
                    Corporate Secure Login
                  </h2>
                </div>

                <div
                  role="group"
                  aria-label="System Language Setting"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-500 ml-1" />
                  <button
                    type="button"
                    onClick={() => onChangeUiLang('bn')}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      uiLang === 'bn'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeUiLang('en')}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      uiLang === 'en'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>

              <p className="mt-1.5 text-sm text-slate-500">
                {isEn
                  ? 'Sign in with your role credentials to access J-Core AI EDSS.'
                  : 'আপনার রোল অনুযায়ী ইউজারনেম ও পাসওয়ার্ড দিয়ে J-Core AI EDSS-এ প্রবেশ করুন।'}
              </p>

              <form onSubmit={handleFormSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="username"
                    className="block text-sm font-medium text-slate-700"
                  >
                    {isEn ? 'Username' : 'ইউজারনেম (Username)'}
                  </label>
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={isEn ? 'ceo or manager' : 'ceo অথবা manager'}
                    className="mt-1.5 w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    {isEn ? 'Password' : 'পাসওয়ার্ড (Password)'}
                  </label>
                  <div className="mt-1.5 relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        isEn ? 'Enter password' : 'পাসওয়ার্ড লিখুন'
                      }
                      className="w-full h-11 pl-3.5 pr-11 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 rounded-md focus-visible:outline-2 focus-visible:outline-teal-600"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {loading
                      ? isEn
                        ? 'Verifying...'
                        : 'যাচাই করা হচ্ছে...'
                      : 'Access J-Core AI EDSS'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-2.5">
                {isEn
                  ? 'Demo Account Quick-Fill (for verification):'
                  : 'ডেমো অ্যাকাউন্ট কুইক-ফিল (যাচাইয়ের জন্য):'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('ceo', 'ceo123')}
                  className="h-10 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate"
                >
                  CEO (ceo / ceo123)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('manager', 'mgr123')}
                  className="h-10 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate"
                >
                  Manager (manager / mgr123)
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
