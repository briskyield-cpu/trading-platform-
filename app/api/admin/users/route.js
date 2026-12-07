import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const admin = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(payload.userId);

    if (!admin || admin.is_admin !== 1) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const users = db.prepare(`
      SELECT
        u.id, u.full_name, u.email, u.phone, u.country, u.balance,
        u.is_admin, u.kyc_status, u.created_at,
        COALESCE((
          SELECT SUM(o.profit_amount)
          FROM orders o
          WHERE o.user_id = u.id AND o.side = 'PROFIT_SAVE'
        ), 0) AS saved_profit
      FROM users u
      ORDER BY u.id ASC
    `).all();

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}