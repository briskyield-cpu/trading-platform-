import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function POST(request, { params }) {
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

    const resolvedParams = await params;
    const txId = parseInt(resolvedParams.id, 10);
    if (!txId) {
      return NextResponse.json({ error: 'Invalid transaction id' }, { status: 400 });
    }

    const { action, note } = await request.json();
    if (action !== 'approve' && action !== 'reject') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
    if (!tx) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    if (tx.status !== 'pending') {
      return NextResponse.json({ error: 'Transaction already reviewed' }, { status: 400 });
    }

    if (action === 'reject') {
      db.prepare(
        'UPDATE transactions SET status = ?, admin_note = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run('rejected', note || null, txId);

      return NextResponse.json({ success: true, message: 'Request rejected' });
    }

    // Approve — move the money
    const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(tx.user_id);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (tx.type === 'withdraw' && user.balance < tx.amount) {
      return NextResponse.json({
        error: `User has insufficient balance ($${user.balance.toFixed(2)}) to approve this withdrawal of $${tx.amount.toFixed(2)}`,
      }, { status: 400 });
    }

    const newBalance =
      tx.type === 'deposit' ? user.balance + tx.amount : user.balance - tx.amount;

    db.prepare('UPDATE users SET balance = ? WHERE id = ?').run(newBalance, tx.user_id);

    db.prepare(
      'UPDATE transactions SET status = ?, admin_note = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run('approved', note || null, txId);

    return NextResponse.json({
      success: true,
      message: `${tx.type === 'deposit' ? 'Credited' : 'Debited'} $${tx.amount.toFixed(2)} — new balance: $${newBalance.toFixed(2)}`,
    });
  } catch (error) {
    console.error('Admin transaction action error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}