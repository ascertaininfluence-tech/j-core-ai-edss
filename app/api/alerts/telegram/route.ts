import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/auth';
import { computeOptimization } from '@/lib/simplex';
import {
  appendAuditLog,
  getAuditLogsForRole,
  getWorkspaceStore,
} from '@/lib/store';

function isValidTelegramChatId(val: string): boolean {
  return /^-?\d{5,20}$/.test(val) || /^@[A-Za-z0-9_]{5,32}$/.test(val);
}

export async function GET(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  return NextResponse.json({
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    hasDefaultChatId: Boolean(process.env.TELEGRAM_CEO_CHAT_ID?.trim()),
  });
}

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  if (user.role !== 'EXECUTIVE') {
    return NextResponse.json(
      { error: 'এক্সিকিউটিভ টেলিগ্রাম রিপোর্ট শুধুমাত্র Executive রোল পাঠাতে পারবেন।' },
      { status: 403 }
    );
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    return NextResponse.json(
      {
        error:
          'সার্ভারে TELEGRAM_BOT_TOKEN সেট করা নেই। অনুগ্রহ করে Settings > Secrets প্যানেলে TELEGRAM_BOT_TOKEN যোগ করুন।',
      },
      { status: 400 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const envChatId = process.env.TELEGRAM_CEO_CHAT_ID?.trim() ?? '';
    const requestedChatId =
      typeof body?.chatId === 'string' ? body.chatId.trim() : '';
    const chatId = requestedChatId || envChatId;

    if (!chatId || !isValidTelegramChatId(chatId)) {
      return NextResponse.json(
        {
          error:
            'সঠিক CEO Telegram Chat ID দিন (যেমন: 123456789 অথবা @username)।',
        },
        { status: 400 }
      );
    }

    const store = getWorkspaceStore();
    const execResult = computeOptimization(store.rows, store.constraints);
    if (!execResult.feasible) {
      return NextResponse.json(
        { error: 'বর্তমান অপ্টিমাইজেশন ফলাফল বৈধ নয়।' },
        { status: 400 }
      );
    }

    const customMessage =
      typeof body?.message === 'string' ? body.message.trim() : '';
    const defaultMessage = [
      '📊 *AI-EDSS দৈনিক এক্সিকিউটিভ রিপোর্ট*',
      `👤 অনুমোদনকারী: ${user.name}`,
      `📦 মোট অর্ডার: ${execResult.metrics.totalUnits.toLocaleString('en-US')} পিস`,
      `💰 মোট বিনিয়োগ (Cash): ৳${execResult.metrics.totalSpent.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
      `📈 সম্ভাব্য নিট মুনাফা: ৳${execResult.metrics.totalProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
      `🕒 সময়: ${new Date().toLocaleString('en-US')}`,
    ].join('\n');

    const textToSend = customMessage
      ? customMessage.slice(0, 3500)
      : defaultMessage;

    const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    const tgRes = await fetch(tgUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: textToSend,
        parse_mode: 'Markdown',
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!tgRes.ok) {
      const errData = await tgRes.json().catch(() => null);
      const reason =
        errData?.description || `Telegram API error (${tgRes.status})`;
      return NextResponse.json(
        { error: `মেসেজ পাঠানো যায়নি: ${reason}` },
        { status: 502 }
      );
    }

    appendAuditLog(
      user,
      'Sent Executive Report via Telegram',
      'Sent Executive Report'
    );

    return NextResponse.json({
      ok: true,
      auditLogs: getAuditLogsForRole(user.role),
    });
  } catch {
    return NextResponse.json(
      { error: 'টেলিগ্রাম সার্ভারে সংযোগ করতে সমস্যা হয়েছে।' },
      { status: 502 }
    );
  }
}
