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

    const positions = db.prepare(`
      SELECT
        p.id, p.user_id, p.symbol, p.type, p.quantity, p.avg_price,
        p.pnl_override, p.created_at,
        u.full_name AS user_name, u.email AS user_email
      FROM positions p
      JOIN users u ON u.id = p.user_id
      ORDER BY u.full_name ASC, p.symbol ASC
    `).all();

    return NextResponse.json({ positions });
  } catch (error) {
    console.error('Admin positions list error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}