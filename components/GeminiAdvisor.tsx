'use client';

import { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Send,
  RotateCcw,
  AlertCircle,
  Bot,
  FileUp,
  Trash2,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Play,
} from 'lucide-react';
import { getPlaybookForRole } from '@/lib/playbook';
import type {
  ChatMessage,
  PolicyDocumentSummary,
  UserProfile,
} from '@/lib/types';

interface GeminiAdvisorProps {
  user: UserProfile;
  token: string;
  uiLang: 'bn' | 'en';
  documents: PolicyDocumentSummary[];
  busyAction: string | null;
  onUploadPdfs: (files: FileList) => Promise<void>;
  onDeletePdf: (docId: string) => Promise<void>;
}

let nextMsgId = 1;
function createChatMessage(
  role: 'user' | 'assistant',
  content: string,
  matchedDocs?: string[]
): ChatMessage {
  nextMsgId += 1;
  return {
    id: `${role}-${nextMsgId}`,
    role,
    content,
    createdAt: '',
    matchedDocs,
  };
}

export default function GeminiAdvisor({
  user,
  token,
  uiLang,
  documents,
  busyAction,
  onUploadPdfs,
  onDeletePdf,
}: GeminiAdvisorProps) {
  const isEn = uiLang === 'en';

  const playbookCategories = getPlaybookForRole(user.role);
  const [playbookOpen, setPlaybookOpen] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    () => playbookCategories[0]?.id ?? ''
  );
  const activeCategory =
    playbookCategories.find((c) => c.id === selectedCategoryId) ??
    playbookCategories[0];

  const [selectedQuestionId, setSelectedQuestionId] = useState(
    () => activeCategory?.questions[0]?.id ?? ''
  );
  const activeQuestion =
    activeCategory?.questions.find((q) => q.id === selectedQuestionId) ??
    activeCategory?.questions[0];

  const getWelcomeText = (lang: 'bn' | 'en') =>
    lang === 'en'
      ? `Welcome to J-Core AI EDSS, ${user.name}! Select a question from the Corporate Routine Decision Playbook below or ask your own question directly.`
      : `স্বাগতম ${user.name}! নিচের কর্পোরেট রুটিন সিদ্ধান্ত মেনু (AI Playbook) থেকে প্রশ্ন বাছাই করুন অথবা সরাসরি আপনার ব্যবসায়িক প্রশ্ন লিখুন।`;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createChatMessage('assistant', getWelcomeText(uiLang)),
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, sending]);

  function handleCategoryChange(newCategoryId: string) {
    setSelectedCategoryId(newCategoryId);
    const nextCat = playbookCategories.find((c) => c.id === newCategoryId);
    setSelectedQuestionId(nextCat?.questions[0]?.id ?? '');
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    try {
      await onUploadPdfs(files);
    } catch (err) {
      setError(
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

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg = createChatMessage('user', trimmed);

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: trimmed,
          preferredLanguage: uiLang,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data?.error ||
            (isEn
              ? 'Gemini AI could not generate a response.'
              : 'Gemini AI উত্তর তৈরি করতে পারেনি।')
        );
        return;
      }

      const assistantMsg = createChatMessage(
        'assistant',
        data.reply,
        Array.isArray(data.matchedDocs) ? data.matchedDocs : []
      );
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError(
        isEn
          ? 'Network error connecting to Gemini AI Copilot.'
          : 'নেটওয়ার্ক ত্রুটির কারণে AI উপদেষ্টার সাথে সংযোগ করা যায়নি।'
      );
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function resetChat() {
    setError(null);
    setMessages([createChatMessage('assistant', getWelcomeText(uiLang))]);
  }

  return (
    <section
      id="advisor-section"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Bot className="w-5 h-5 text-teal-700 shrink-0" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              J-Core Gemini AI Copilot (Data + PDF RAG)
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
              <span>Role: {user.role}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {documents.length}{' '}
                {isEn ? 'PDF docs linked' : 'PDF ডকুমেন্ট সংযুক্ত'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            className={`h-8 px-3 flex items-center gap-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              busyAction === 'pdf' ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              disabled={busyAction === 'pdf'}
              onChange={(e) => void handlePdfUpload(e)}
              className="sr-only"
            />
            <FileUp className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'pdf'
                ? isEn
                  ? 'Indexing...'
                  : 'ইনডেক্সিং...'
                : isEn
                  ? 'Upload PDF'
                  : 'PDF আপলোড করুন'}
            </span>
          </label>

          <button
            type="button"
            onClick={resetChat}
            className="h-8 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'New Chat' : 'নতুন চ্যাট'}</span>
          </button>
        </div>
      </div>

      {documents.length > 0 && (
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="font-medium text-slate-700">
            {isEn ? 'Linked Policies:' : 'সংযুক্ত পলিসি:'}
          </span>
          {documents.map((doc) => (
            <span
              key={doc.id}
              className="inline-flex items-center gap-1.5 text-slate-700"
            >
              <span className="truncate max-w-[180px]">{doc.fileName}</span>
              <span className="font-mono text-[11px] text-slate-400">
                ({doc.chunkCount})
              </span>
              <button
                type="button"
                onClick={() => void onDeletePdf(doc.id)}
                aria-label={`Remove ${doc.fileName}`}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Corporate Routine Decision Playbook (Expander) */}
      <div className="bg-slate-50 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setPlaybookOpen((prev) => !prev)}
          aria-expanded={playbookOpen}
          className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <ClipboardList className="w-4 h-4 text-teal-700 shrink-0" />
            <span>
              {isEn
                ? 'Corporate Routine Decision Playbook (1-Click Analysis)'
                : 'কর্পোরেট রুটিন সিদ্ধান্ত মেনু (এক ক্লিকে প্রশ্ন করুন)'}
            </span>
          </span>
          {playbookOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {playbookOpen && activeCategory && activeQuestion && (
          <div className="px-5 pb-4 pt-1 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="playbook-category"
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  {isEn
                    ? 'Select Decision Domain:'
                    : 'সিদ্ধান্তের ক্ষেত্র নির্বাচন করুন:'}
                </label>
                <select
                  id="playbook-category"
                  value={activeCategory.id}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  disabled={sending}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
                >
                  {playbookCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {isEn ? cat.labelEn : cat.labelBn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="playbook-question"
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  {isEn ? 'Select Routine Question:' : 'প্রশ্ন বাছাই করুন:'}
                </label>
                <select
                  id="playbook-question"
                  value={activeQuestion.id}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  disabled={sending}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
                >
                  {activeCategory.questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {isEn ? q.en : q.bn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
              <p className="text-xs text-slate-600 leading-snug">
                {isEn ? activeQuestion.en : activeQuestion.bn}
              </p>
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  void sendMessage(isEn ? activeQuestion.en : activeQuestion.bn)
                }
                className="h-9 px-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? 'Run Playbook Analysis'
                    : 'এই প্রশ্নের বিশ্লেষণ দেখুন'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Message list */}
      <div
        ref={scrollRef}
        className="p-5 space-y-4 h-[400px] overflow-y-auto bg-white"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="markdown-body">
                    <Markdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </Markdown>
                  </div>
                )}

                {!isUser && msg.matchedDocs && msg.matchedDocs.length > 0 && (
                  <p className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                    {isEn ? 'Policy References:' : 'পলিসি রেফারেন্স:'}{' '}
                    {msg.matchedDocs.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500">
              {isEn
                ? 'Analyzing supply data and policy context...'
                : 'ডেটা ও পলিসি বিশ্লেষণ করা হচ্ছে...'}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mb-3 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          placeholder={
            isEn
              ? 'Ask anything about optimization, budget, or policies...'
              : 'যেকোনো প্রশ্ন করুন (বাংলা বা English)...'
          }
          className="flex-1 h-11 px-4 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-11 px-4 flex items-center gap-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{isEn ? 'Send' : 'পাঠান'}</span>
        </button>
      </form>
    </section>
  );
}
