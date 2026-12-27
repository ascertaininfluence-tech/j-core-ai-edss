import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import { getGeminiClient } from '@/lib/gemini';
import { retrieveTopChunks } from '@/lib/rag';
import { computeOptimization } from '@/lib/simplex';
import { getWorkspaceStore } from '@/lib/store';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function formatTableForPrompt(
  headers: string[],
  rows: Array<Record<string, string | number>>
): string {
  const headerLine = `| ${headers.join(' | ')} |`;
  const sepLine = `| ${headers.map(() => '---').join(' | ')} |`;
  const dataLines = rows.map(
    (r) => `| ${headers.map((h) => String(r[h] ?? '')).join(' | ')} |`
  );
  return [headerLine, sepLine, ...dataLines].join('\n');
}

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const preferredLanguage: 'auto' | 'bn' | 'en' =
      body?.preferredLanguage === 'bn' || body?.preferredLanguage === 'en'
        ? body.preferredLanguage
        : 'auto';
    const history: IncomingMessage[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (m: IncomingMessage) =>
              (m?.role === 'user' || m?.role === 'assistant') &&
              typeof m?.content === 'string'
          )
          .slice(-6)
      : [];

    if (!prompt) {
      return NextResponse.json(
        { error: 'অনুগ্রহ করে আপনার প্রশ্ন লিখুন।' },
        { status: 400 }
      );
    }

    const store = getWorkspaceStore();
    const execResult = computeOptimization(store.rows, store.constraints);

    // Retrieve top-4 policy/contract chunks from vector/lexical store
    const topChunks = await retrieveTopChunks(prompt, store.chunks, 4);
    const pdfContext =
      topChunks.length > 0
        ? topChunks
            .map((c) => `[ডকুমেন্ট: ${c.docName}]\n${c.text}`)
            .join('\n---\n')
        : 'কোনো PDF পলিসি ডকুমেন্ট আপলোড করা হয়নি।';
    const matchedDocs = Array.from(new Set(topChunks.map((c) => c.docName)));

    let allowedTable = 'অপ্টিমাইজেশন ফলাফল পাওয়া যায়নি।';
    let financialNote = '';

    if (user.role === 'EXECUTIVE') {
      if (execResult.feasible) {
        const unspentBudget = Math.max(
          0,
          store.constraints.totalBudget - execResult.metrics.totalSpent
        );
        allowedTable = formatTableForPrompt(
          [
            'Product',
            'Supplier',
            'Unit_Cost',
            'Selling_Price',
            'Lead_Time_Days',
            'Max_Supply',
            'Forecast_Demand',
            'Optimal_Order',
            'Total_Cost',
            'Net_Profit',
          ],
          execResult.rows as unknown as Array<Record<string, string | number>>
        );
        financialNote = `ব্যবহারকারী একজন EXECUTIVE (CEO/MD); তাকে পূর্ণাঙ্গ আর্থিক ও গাণিতিক বিশ্লেষণ দেবে। মোট বাজেট সীমা: ৳${store.constraints.totalBudget.toLocaleString('en-US')} | মোট ব্যবহৃত ক্যাশ: ৳${execResult.metrics.totalSpent.toLocaleString('en-US')} (${execResult.metrics.budgetUtilizationPercent}%) | অব্যবহৃত বাজেট: ৳${unspentBudget.toLocaleString('en-US')} | আগামী মাসের সম্ভাব্য নিট লাভ (Net Profit): ৳${execResult.metrics.totalProfit.toLocaleString('en-US')} | গড় ROI: ${execResult.metrics.roiPercent}% | গুদামের ধারণক্ষমতা: ${store.constraints.warehouseCapacity} পিস (ব্যবহৃত: ${execResult.metrics.totalUnits} পিস, ${execResult.metrics.warehouseUtilizationPercent}%) | ডেলিভারি দেরি পেনাল্টি: ৳${store.constraints.delayPenalty}/দিন।`;
      } else {
        financialNote = `অপ্টিমাইজেশন ব্যর্থ: ${execResult.reason ?? 'শর্তাবলী অসঙ্গত'}`;
      }
    } else {
      // Strict RBAC isolation: Operations Manager receives zero cost/price/budget/profit data
      if (execResult.feasible) {
        const opsRows = execResult.rows.map((r) => ({
          Product: r.Product,
          Supplier: r.Supplier,
          Lead_Time_Days: r.Lead_Time_Days,
          Max_Supply: r.Max_Supply,
          Forecast_Demand: r.Forecast_Demand,
          Optimal_Order: r.Optimal_Order,
        }));
        allowedTable = formatTableForPrompt(
          [
            'Product',
            'Supplier',
            'Lead_Time_Days',
            'Max_Supply',
            'Forecast_Demand',
            'Optimal_Order',
          ],
          opsRows
        );
        financialNote = `ব্যবহারকারী একজন Operations Manager (OPERATIONS রোল); নিরাপত্তার কারণে পণ্যের ক্রয়মূল্য (Unit Cost), বিক্রয়মূল্য (Selling Price), মোট বাজেট (Cash Limit), ব্যবহৃত ক্যাশ, ROI বা নিট মুনাফার কোনো তথ্য জানানো কঠোরভাবে নিষেধ। গুদাম ক্ষমতা: ${store.constraints.warehouseCapacity} পিস | মোট অনুমোদিত অর্ডার: ${execResult.metrics.totalUnits} পিস (${execResult.metrics.warehouseUtilizationPercent}% ব্যবহৃত)। অর্ডার, লিড-টাইম, সরবরাহ ক্ষমতা ও স্টক-আউট ঝুঁকির পূর্ণ ব্যাখ্যা দেবে।`;
      } else {
        financialNote =
          'ব্যবহারকারী একজন Operations Manager; আর্থিক তথ্য প্রকাশ নিষেধ। বর্তমান অপারেশনাল সীমার মধ্যে অপ্টিমাইজেশন সম্ভব হয়নি।';
      }
    }

    const structureRules =
      preferredLanguage === 'en'
        ? `Response Structure (Executive-Ready 3-Part Format):
1. **Executive Answer**: Start with 1-2 crisp, data-backed headline sentences directly answering the question with exact figures.
2. **Data Reasoning**: Present mathematical reasoning, constraint effects, and key product/supplier metrics using bullet points and a concise Markdown table where helpful. Never speculate or fabricate numbers.
3. **Actionable Recommendations**: Conclude with 2-3 concrete, practical management actions (highlighting cashflow/budget gaps for Executives or stockout/lead-time risks).
4. Respond strictly in clear, professional English.`
        : `উত্তর দেওয়ার নিয়ম (Executive-Ready ৩-অংশ কাঠামো):
১. **মূল উত্তর (Executive Answer):** প্রথমে ১-২ লাইনে সরাসরি ও সংখ্যাভিত্তিক মূল উত্তর দেবে।
২. **গাণিতিক কারণ ও ডেটা বিশ্লেষণ (Data Reasoning):** বুলেট পয়েন্ট ও প্রয়োজনীয় Markdown টেবিলে টেবিলের নির্ভুল সংখ্যা ব্যবহার করে গাণিতিক কারণ দেখাবে। কোনো সংখ্যা অনুমান বা মনগড়া তৈরি করবে না।
৩. **করণীয় পদক্ষেপ (Actionable Recommendations):** শেষে ব্যবস্থাপনার জন্য ২-৩টি কার্যকর ও বাস্তবসম্মত পদক্ষেপ প্রস্তাব করবে (বাজেট ঘাটতি, স্টক-আউট বা লিড-টাইম ঝুঁকিসহ)।
${
  preferredLanguage === 'bn'
    ? '৪. উত্তর অবশ্যই সহজ, প্রাঞ্জল ও কর্পোরেট বাংলায় (Bengali) প্রদান করবে (প্রযুক্তিগত/পণ্যের নাম ইংরেজিতে থাকতে পারে)।'
    : '৪. ব্যবহারকারী বাংলায় প্রশ্ন করলে কর্পোরেট বাংলায় এবং ইংরেজিতে প্রশ্ন করলে পেশাদার ইংরেজিতে উত্তর দেবে।'
}`;

    const systemInstruction = `You are J-Core AI EDSS (Jubayer Core AI Enterprise Decision Support System), a senior Corporate Enterprise Decision Support AI & Virtual CFO Advisor engineered by Jobayer's Lab under Lorance Soft Work Corporation (Lead Developer & Architect: MD. ABDULLAH AL JUBAYER).
Active User: ${user.name} | Security Role: ${user.role}.

কঠোর নিরাপত্তা ও ডেটা নির্দেশনা:
${financialNote}

${structureRules}

[আগামী মাসের অপ্টিমাইজেশন ও পূর্বাভাস ডেটা]
${allowedTable}

[কোম্পানির PDF পলিসি/চুক্তির প্রাসঙ্গিক অংশ]
${pdfContext}`;

    const ai = getGeminiClient();

    const conversationTranscript = history
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n');

    const fullPrompt = conversationTranscript
      ? `পূর্ববর্তী কথোপকথন:\n${conversationTranscript}\n\nবর্তমান প্রশ্ন:\n${prompt}`
      : prompt;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: fullPrompt,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    const reply =
      response.text?.trim() ||
      'দুঃখিত, এই মুহূর্তে উত্তর তৈরি করা সম্ভব হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

    return NextResponse.json({
      reply,
      matchedDocs,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Gemini AI সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
