import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const COMMISSION_RATE = 0.005;

export async function POST(request) {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const userId = payload.userId;
    const { symbol, type, side, quantity, price } = await request.json();

    if (!symbol || !type || !side || !quantity || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const qty = parseFloat(quantity);
    const px = parseFloat(price);
    if (!qty || qty <= 0 || !px || px <= 0) {
      return NextResponse.json({ error: 'Invalid quantity or price' }, { status: 400 });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const subtotal = qty * px;
    const commission = subtotal * COMMISSION_RATE;

    const existing = db.prepare(
      'SELECT * FROM positions WHERE user_id = ? AND symbol = ?'
    ).get(userId, symbol);

    if (side === 'BUY') {
      const totalCost = subtotal + commission;

      if (user.balance < totalCost) {
        return NextResponse.json({
          error: `Insufficient balance. Need $${totalCost.toFixed(2)} (incl. $${commission.toFixed(2)} commission), have $${user.balance.toFixed(2)}`,
        }, { status: 400 });
      }

      const newBalance = user.balance - totalCost;
      db.prepare('UPDATE users SET balance = ? WHERE id = ?').run(newBalance, userId);

      // Position avg_price tracks asset price only (not commission) so P&L math stays clean
      if (existing) {
        const newQty = existing.quantity + qty;
        const newAvg = ((existing.quantity * existing.avg_price) + subtotal) / newQty;
        db.prepare('UPDATE positions SET quantity = ?, avg_price = ? WHERE id = ?')
          .run(newQty, newAvg, existing.id);
      } else {
        db.prepare(
          'INSERT INTO positions (user_id, symbol, type, quantity, avg_price) VALUES (?, ?, ?, ?, ?)'
        ).run(userId, symbol, type, qty, px);
      }
    } else if (side === 'SELL') {
      if (!existing || existing.quantity < qty) {
        const held = existing ? existing.quantity : 0;
        return NextResponse.json({
          error: `Insufficient position. Trying to sell ${qty}, holding ${held}`,
        }, { status: 400 });
      }

      const netProceeds = subtotal - commission;
      const newBalance = user.balance + netProceeds;
      db.prepare('UPDATE users SET balance = ? WHERE id = ?').run(newBalance, userId);

      if (existing.quantity === qty) {
        db.prepare('DELETE FROM positions WHERE id = ?').run(existing.id);
      } else {
        db.prepare('UPDATE positions SET quantity = quantity - ? WHERE id = ?')
          .run(qty, existing.id);
      }
    } else {
      return NextResponse.json({ error: 'Invalid side' }, { status: 400 });
    }

    db.prepare(
      'INSERT INTO orders (user_id, symbol, side, quantity, price, commission, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(userId, symbol, side, qty, px, commission, 'FILLED');

    const updated = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);

    return NextResponse.json({
      success: true,
      message: `${side === 'BUY' ? 'Bought' : 'Sold'} ${qty} ${symbol} @ $${px}`,
      subtotal,
      commission,
      netAmount: side === 'BUY' ? subtotal + commission : subtotal - commission,
      newBalance: updated.balance,
    });
  } catch (error) {
    console.error('Order error:', error);
    return NextResponse.json({ error: 'Order failed' }, { status: 500 });
  }
}