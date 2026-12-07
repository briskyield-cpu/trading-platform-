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

    const orders = db.prepare(`
      SELECT id, symbol, type, order_type, side, quantity, trigger_price, status, created_at
      FROM pending_orders
      WHERE user_id = ? AND status = 'open'
      ORDER BY id DESC
    `).all(payload.userId);

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Pending orders error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}