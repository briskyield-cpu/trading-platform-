import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const KYC_WITHDRAWAL_THRESHOLD = 10000;

export async function POST(request) {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const body = await request.json();
    const { type, method, asset, amount, destination } = body;

    if (!type || !method || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (type !== 'deposit' && type !== 'withdraw') {
      return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
    }

    if (method !== 'crypto' && method !== 'bank') {
      return NextResponse.json({ error: 'Invalid method' }, { status: 400 });
    }

    const amt = parseFloat(amount);
    if (!amt || amt <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    if (method === 'crypto' && !['BTC', 'USDT', 'ETH'].includes(asset)) {
      return NextResponse.json({ error: 'Invalid crypto asset' }, { status: 400 });
    }

    const user = db.prepare('SELECT balance, kyc_tier FROM users WHERE id = ?').get(payload.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (type === 'withdraw') {
      if (!destination || typeof destination !== 'string') {
        return NextResponse.json({ error: 'Destination details are required' }, { status: 400 });
      }

      if (user.balance < amt) {
        return NextResponse.json({
          error: `Insufficient balance. Available: $${user.balance.toFixed(2)}`,
        }, { status: 400 });
      }

      // KYC threshold check — withdrawals above the limit require verification
      if (amt > KYC_WITHDRAWAL_THRESHOLD && user.kyc_tier < 1) {
        return NextResponse.json({
          error: `KYC verification is required for withdrawals over $${KYC_WITHDRAWAL_THRESHOLD.toLocaleString()}. Please complete identity verification in your settings.`,
          requires_kyc: true,
        }, { status: 403 });
      }
    }

    db.prepare(`
      INSERT INTO transactions (user_id, type, method, asset, amount, destination, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      payload.userId,
      type,
      method,
      method === 'crypto' ? asset : null,
      amt,
      type === 'withdraw' ? destination : null
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Wallet request error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}