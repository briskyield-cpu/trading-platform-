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

    const orders = db.prepare(
      'SELECT id, symbol, side, quantity, price, commission, profit_amount, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 100'
    ).all(payload.userId);

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Order history error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}