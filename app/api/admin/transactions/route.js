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

    const admin = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(payload.userId);
    if (!admin || admin.is_admin !== 1) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const transactions = db.prepare(`
      SELECT
        t.id, t.user_id, t.type, t.method, t.asset, t.amount, t.destination,
        t.status, t.created_at,
        u.full_name AS user_name, u.email AS user_email, u.balance AS user_balance
      FROM transactions t
      JOIN users u ON u.id = t.user_id
      WHERE t.status = 'pending'
      ORDER BY t.id ASC
    `).all();

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Admin transactions error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}