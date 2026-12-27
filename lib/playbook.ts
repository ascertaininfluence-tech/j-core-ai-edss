import type { UserRole } from './types';

export interface PlaybookQuestion {
  id: string;
  roles: UserRole[];
  bn: string;
  en: string;
}

export interface PlaybookCategory {
  id: string;
  roles: UserRole[];
  labelBn: string;
  labelEn: string;
  questions: PlaybookQuestion[];
}

/**
 * Corporate Routine Decision Playbook (DECISION_PLAYBOOK)
 * Add new routine questions simply by appending an entry to `questions`.
 */
export const DECISION_PLAYBOOK: PlaybookCategory[] = [
  {
    id: 'profit-cashflow',
    roles: ['EXECUTIVE'],
    labelBn: '💰 মুনাফা ও ফিন্যান্স (Profit & Cash Flow)',
    labelEn: '💰 Profit & Cash Flow',
    questions: [
      {
        id: 'net-profit-breakdown',
        roles: ['EXECUTIVE'],
        bn: 'আগামী মাসে আমাদের ব্যবসায় সম্ভাব্য নিট লাভ কত হতে পারে এবং পণ্যভিত্তিক লাভের হিসাব কী?',
        en: 'What is our projected net profit next month, and what is the product-wise profit breakdown?',
      },
      {
        id: 'highest-roi-product',
        roles: ['EXECUTIVE'],
        bn: 'কোন পণ্যে প্রতি টাকা বিনিয়োগে সবচেয়ে বেশি রিটার্ন (ROI) পাওয়া যাচ্ছে?',
        en: 'Which product yields the highest Return on Investment (ROI) per Taka invested?',
      },
      {
        id: 'budget-increase-impact',
        roles: ['EXECUTIVE'],
        bn: 'আমরা যদি ক্রয় বাজেট আরও ১,০০,০০০ টাকা বাড়াই, তবে নিট মুনাফায় কী প্রভাব পড়বে?',
        en: 'If we increase the procurement budget by ৳1,00,000, what will be the impact on net profit?',
      },
      {
        id: 'budget-opportunity-cost',
        roles: ['EXECUTIVE'],
        bn: 'বর্তমান বাজেট ঘাটতির কারণে কত টাকার সম্ভাব্য মুনাফা হাতছাড়া হচ্ছে (Opportunity Cost)?',
        en: 'How much potential profit (Opportunity Cost) is being lost due to current budget constraints?',
      },
    ],
  },
  {
    id: 'vendor-leadtime',
    roles: ['EXECUTIVE', 'OPERATIONS'],
    labelBn: '🚚 সাপ্লাই চেইন ও ভেন্ডর (Vendor & Lead-Time)',
    labelEn: '🚚 Vendor & Lead-Time',
    questions: [
      {
        id: 'supplier-allocation-exec',
        roles: ['EXECUTIVE'],
        bn: 'খরচ ও ডেলিভারি সময় বিবেচনায় কোন সাপ্লায়ারকে কোন পণ্য বেশি অর্ডার দেওয়া উচিত এবং কেন?',
        en: 'Considering cost and delivery time, which supplier should receive more orders for each product and why?',
      },
      {
        id: 'supplier-allocation-ops',
        roles: ['OPERATIONS'],
        bn: 'লিড-টাইম ও সরবরাহ ক্ষমতা বিবেচনায় কোন সাপ্লায়ারকে কোন পণ্য বেশি অর্ডার দেওয়া উচিত এবং কেন?',
        en: 'Considering lead time and supply capacity, which supplier should receive more orders for each product and why?',
      },
      {
        id: 'supplier-dependency-backup',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'কোন সাপ্লায়ারের ওপর নির্ভরশীলতা সবচেয়ে বেশি এবং বিকল্প সাপ্লায়ারের পরিকল্পনা কী হওয়া উচিত?',
        en: 'Which supplier do we depend on the most, and what should our backup supplier plan be?',
      },
      {
        id: 'delay-penalty-double',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'ডেলিভারি দেরির ঝুঁকি খরচ (Delay Penalty) দ্বিগুণ হলে অর্ডার পরিকল্পনায় কী পরিবর্তন আসবে?',
        en: 'How would the order allocation change if the delivery delay penalty doubled?',
      },
    ],
  },
  {
    id: 'inventory-risk',
    roles: ['EXECUTIVE', 'OPERATIONS'],
    labelBn: '📦 ইনভেন্টরি ও স্টক-আউট ঝুঁকি (Inventory Risk)',
    labelEn: '📦 Inventory & Stockout Risk',
    questions: [
      {
        id: 'stockout-shortfall',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'কোন কোন পণ্যে চাহিদার তুলনায় স্টক-আউট (Stockout) ঝুঁকি রয়েছে এবং কত পিস ঘাটতি থাকছে?',
        en: 'Which products face stockout risk against forecast demand, and what is the exact unit shortfall?',
      },
      {
        id: 'warehouse-utilization',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'গুদামের ধারণক্ষমতা (Warehouse Capacity) পূর্ণ ব্যবহার হচ্ছে কি? না হলে কীভাবে কাজে লাগানো যায়?',
        en: 'Is warehouse capacity being fully utilized? If not, how can the remaining space be used?',
      },
      {
        id: 'reduce-low-margin',
        roles: ['EXECUTIVE'],
        bn: 'ধীরগতির বা কম লাভজনক কোন পণ্যের অর্ডার কমিয়ে ক্যাশ-ফ্লো বাঁচানো উচিত?',
        en: 'Which slow-moving or lower-margin product orders should be reduced to preserve cash flow?',
      },
    ],
  },
  {
    id: 'policy-compliance',
    roles: ['EXECUTIVE', 'OPERATIONS'],
    labelBn: '📜 কোম্পানি পলিসি ও কমপ্লায়েন্স (PDF Policy Audit)',
    labelEn: '📜 Policy & Compliance Audit',
    questions: [
      {
        id: 'policy-violation-check',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'এই অপ্টিমাইজড অর্ডার পরিকল্পনায় আপলোড করা PDF পলিসি বা সাপ্লায়ার চুক্তির কোনো শর্ত ভঙ্গ হচ্ছে কি?',
        en: 'Does this optimized order plan violate any uploaded PDF policy or supplier contract terms?',
      },
      {
        id: 'payment-penalty-terms',
        roles: ['EXECUTIVE', 'OPERATIONS'],
        bn: 'সাপ্লায়ারদের সাথে পেমেন্ট টার্মস ও জরিমানা সংক্রান্ত কী কী নিয়ম PDF ডকুমেন্টে আছে?',
        en: 'What payment terms and penalty rules with suppliers are specified in the uploaded PDF documents?',
      },
      {
        id: 'board-executive-summary',
        roles: ['EXECUTIVE'],
        bn: 'বোর্ড মিটিংয়ে উপস্থাপনের জন্য পুরো ক্রয় ও মুনাফা পরিকল্পনার একটি সংক্ষিপ্ত এক্সিকিউটিভ সামারি (Executive Summary) তৈরি করো।',
        en: 'Create a concise Executive Summary of the entire procurement and profit plan ready to present at a Board Meeting.',
      },
      {
        id: 'ops-briefing-summary',
        roles: ['OPERATIONS'],
        bn: 'ম্যানেজমেন্ট ব্রিফিংয়ে উপস্থাপনের জন্য পুরো অর্ডার, লিড-টাইম ও গুদাম পরিকল্পনার একটি সংক্ষিপ্ত অপারেশনাল সামারি তৈরি করো।',
        en: 'Create a concise Operational Summary of the entire order, lead-time, and warehouse plan for a management briefing.',
      },
    ],
  },
];

export function getPlaybookForRole(role: UserRole): PlaybookCategory[] {
  return DECISION_PLAYBOOK.filter((cat) => cat.roles.includes(role))
    .map((cat) => ({
      ...cat,
      questions: cat.questions.filter((q) => q.roles.includes(role)),
    }))
    .filter((cat) => cat.questions.length > 0);
}
