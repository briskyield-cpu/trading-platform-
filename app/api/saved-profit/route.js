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

    const user = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(payload.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const userRow = db.prepare(`
      SELECT COALESCE(SUM(profit_amount), 0) AS total
      FROM orders
      WHERE user_id = ? AND side = 'PROFIT_SAVE'
    `).get(payload.userId);

    const mySavedProfit = userRow?.total || 0;

    let platformSavedProfit = null;
    if (user.is_admin === 1) {
      const platformRow = db.prepare(`
        SELECT COALESCE(SUM(profit_amount), 0) AS total
        FROM orders
        WHERE side = 'PROFIT_SAVE'
      `).get();
      platformSavedProfit = platformRow?.total || 0;
    }

    return NextResponse.json({
      mySavedProfit,
      platformSavedProfit,
    });
  } catch (error) {
    console.error('Saved profit error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}