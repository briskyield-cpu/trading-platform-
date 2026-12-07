import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const VALID_TYPES = ['limit', 'stop_loss', 'take_profit'];

export async function POST(request) {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { symbol, type, side, quantity, triggerPrice, orderType } = await request.json();

    if (!symbol || !type || !side || !quantity || !triggerPrice) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (side !== 'BUY' && side !== 'SELL') {
      return NextResponse.json({ error: 'Invalid side' }, { status: 400 });
    }

    const finalType = VALID_TYPES.includes(orderType) ? orderType : 'limit';

    const qty = parseFloat(quantity);
    const tp = parseFloat(triggerPrice);
    if (!qty || qty <= 0 || !tp || tp <= 0) {
      return NextResponse.json({ error: 'Invalid quantity or trigger price' }, { status: 400 });
    }

    const info = db.prepare(`
      INSERT INTO pending_orders (user_id, symbol, type, order_type, side, quantity, trigger_price, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'open')
    `).run(payload.userId, symbol, type, finalType, side, qty, tp);

    return NextResponse.json({ success: true, orderId: info.lastInsertRowid, orderType: finalType });
  } catch (error) {
    console.error('Limit order error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}