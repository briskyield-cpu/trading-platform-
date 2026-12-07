import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function POST(request) {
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

    const { userId, amount, action } = await request.json();

    if (!userId || !amount || !action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (action !== 'credit' && action !== 'debit') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const newBalance =
      action === 'credit' ? user.balance + amount : user.balance - amount;

    if (newBalance < 0) {
      return NextResponse.json({ error: 'Insufficient balance for this debit' }, { status: 400 });
    }

    db.prepare('UPDATE users SET balance = ? WHERE id = ?').run(newBalance, userId);

    const verb = action === 'credit' ? 'Added' : 'Removed';
    return NextResponse.json({
      success: true,
      message: `${verb} $${amount.toFixed(2)} — new balance: $${newBalance.toFixed(2)}`,
    });
  } catch (error) {
    console.error('Admin credit error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}