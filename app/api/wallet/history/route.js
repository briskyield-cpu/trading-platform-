import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const transactions = db.prepare(
      'SELECT id, type, method, asset, amount, status, admin_note, created_at, reviewed_at FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 100'
    ).all(payload.userId);

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Wallet history error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}