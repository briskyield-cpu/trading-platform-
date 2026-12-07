import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const COMMISSION_RATE = 0.005;
const priceCache = new Map();
const CACHE_MS = 60 * 1000;

async function fetchPrice(symbol, type) {
  const key = `${type}:${symbol}`;
  const cached = priceCache.get(key);
  if (cached && Date.now() - cached.time < CACHE_MS) {
    return cached.price;
  }

  try {
    let url;
    if (type === 'stock') {
      const apiKey = process.env.TWELVE_DATA_KEY;
      url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(symbol)}&apikey=${apiKey}`;
      const res = await fetch(url);
      const data = await res.json();
      const price = data.price ? parseFloat(data.price) : null;
      if (price) priceCache.set(key, { price, time: Date.now() });
      return price;
    }

    const apiKey = process.env.FCS_API_KEY;
    const clean = symbol.replace('/', '');
    if (type === 'forex') {
      url = `https://api-v4.fcsapi.com/forex/latest?symbol=${clean}&access_key=${apiKey}`;
    } else {
      url = `https://api-v4.fcsapi.com/crypto/latest?symbol=${clean}T&access_key=${apiKey}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    const list = Array.isArray(data.response) ? data.response : [data.response];
    let item = list.find((x) => x?.ticker && x.ticker.includes(clean) && x.ticker.startsWith('FX:'));
    if (!item) item = list.find((x) => x?.ticker && x.ticker.includes(clean));
    if (!item) item = list[0];
    const price = item?.active?.c ?? null;
    if (price) priceCache.set(key, { price: parseFloat(price), time: Date.now() });
    return price ? parseFloat(price) : null;
  } catch {
    return null;
  }
}

export async function POST() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const userId = payload.userId;
    const openOrders = db.prepare(
      "SELECT * FROM pending_orders WHERE user_id = ? AND status = 'open'"
    ).all(userId);

    const triggered = [];
    const skipped = [];

    for (const order of openOrders) {
      const currentPrice = await fetchPrice(order.symbol, order.type);
      if (currentPrice === null) {
        skipped.push({ id: order.id, reason: 'price unavailable' });
        continue;
      }

      let shouldTrigger = false;
      if (order.order_type === 'limit') {
        if (order.side === 'BUY' && currentPrice <= order.trigger_price) shouldTrigger = true;
        if (order.side === 'SELL' && currentPrice >= order.trigger_price) shouldTrigger = true;
      } else if (order.order_type === 'stop_loss') {
        if (currentPrice <= order.trigger_price) shouldTrigger = true;
      } else if (order.order_type === 'take_profit') {
        if (currentPrice >= order.trigger_price) shouldTrigger = true;
      }

      if (!shouldTrigger) {
        skipped.push({ id: order.id, reason: 'condition not met', currentPrice });
        continue;
      }

      const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);
      const qty = order.quantity;
      const px = currentPrice;
      const subtotal = qty * px;
      const commission = subtotal * COMMISSION_RATE;

      if (order.side === 'BUY') {
        const totalCost = subtotal + commission;
        if (user.balance < totalCost) {
          db.prepare("UPDATE pending_orders SET status = 'cancelled' WHERE id = ?").run(order.id);
          skipped.push({ id: order.id, reason: 'insufficient balance — cancelled' });
          continue;
        }

        db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(totalCost, userId);

        const existing = db.prepare(
          'SELECT * FROM positions WHERE user_id = ? AND symbol = ?'
        ).get(userId, order.symbol);

        if (existing) {
          const newQty = existing.quantity + qty;
          const newAvg = ((existing.quantity * existing.avg_price) + subtotal) / newQty;
          db.prepare('UPDATE positions SET quantity = ?, avg_price = ? WHERE id = ?')
            .run(newQty, newAvg, existing.id);
        } else {
          db.prepare(
            'INSERT INTO positions (user_id, symbol, type, quantity, avg_price) VALUES (?, ?, ?, ?, ?)'
          ).run(userId, order.symbol, order.type, qty, px);
        }
      } else if (order.side === 'SELL') {
        const existing = db.prepare(
          'SELECT * FROM positions WHERE user_id = ? AND symbol = ?'
        ).get(userId, order.symbol);

        if (!existing || existing.quantity < qty) {
          db.prepare("UPDATE pending_orders SET status = 'cancelled' WHERE id = ?").run(order.id);
          skipped.push({ id: order.id, reason: 'insufficient position — cancelled' });
          continue;
        }

        const netProceeds = subtotal - commission;
        db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(netProceeds, userId);

        if (existing.quantity === qty) {
          db.prepare('DELETE FROM positions WHERE id = ?').run(existing.id);
        } else {
          db.prepare('UPDATE positions SET quantity = quantity - ? WHERE id = ?').run(qty, existing.id);
        }
      }

      db.prepare(
        'INSERT INTO orders (user_id, symbol, side, quantity, price, commission, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(userId, order.symbol, order.side, qty, px, commission, 'FILLED');

      db.prepare(
        "UPDATE pending_orders SET status = 'triggered', triggered_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(order.id);

      triggered.push({ id: order.id, symbol: order.symbol, side: order.side, price: px });
    }

    return NextResponse.json({ success: true, triggered, skipped });
  } catch (error) {
    console.error('Check pending error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}