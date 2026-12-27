import { NextRequest, NextResponse } from 'next/server';
import { revokeSessionToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  revokeSessionToken(req.headers.get('authorization'));
  return NextResponse.json({ ok: true });
}
