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
    const user = db.prepare('SELECT id, full_name, email, phone, country, balance, is_admin, kyc_status, kyc_tier, (SELECT COALESCE(SUM(commission), 0) FROM orders WHERE user_id = users.id AND commission > 0) AS total_fees_paid FROM users WHERE id = ?').get(payload.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 401 });
    return NextResponse.json({ user });
  } catch (error) {
    console.error('Me error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}