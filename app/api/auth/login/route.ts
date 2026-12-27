import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser, issueSessionToken } from '@/lib/auth';
import { appendAuditLog } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    const user = authenticateUser(username, password);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid Username or Password!' },
        { status: 401 }
      );
    }

    appendAuditLog(
      user,
      'Logged into J-Core AI EDSS',
      'Logged into J-Core AI EDSS'
    );

    const token = issueSessionToken(user);
    return NextResponse.json({ token, user });
  } catch {
    return NextResponse.json(
      { error: 'লগইন অনুরোধ প্রক্রিয়াকরণে ত্রুটি হয়েছে।' },
      { status: 400 }
    );
  }
}
