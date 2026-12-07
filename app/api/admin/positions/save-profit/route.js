import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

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

export async function POST(request) {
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

    const { positionId, note } = await request.json();
    if (!positionId) {
      return NextResponse.json({ error: 'positionId is required' }, { status: 400 });
    }

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return NextResponse.json({ error: 'Position not found' }, { status: 404 });
    }

    const user = db.prepare('SELECT id, balance FROM users WHERE id = ?').get(position.user_id);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const currentPrice = await fetchPrice(position.symbol, position.type);
    if (currentPrice === null) {
      return NextResponse.json({ error: 'Could not fetch current market price' }, { status: 502 });
    }

    const value = currentPrice * position.quantity;
    const cost = position.avg_price * position.quantity;
    const calculatedPnl = value - cost;

    const hasOverride = position.pnl_override !== null && position.pnl_override !== undefined;
    const effectivePnl = hasOverride ? position.pnl_override : calculatedPnl;

    if (!Number.isFinite(effectivePnl) || effectivePnl <= 0) {
      return NextResponse.json({
        error: `No profit to save — position P&L is ${effectivePnl < 0 ? 'negative' : 'zero'} ($${Number(effectivePnl).toFixed(2)})`,
      }, { status: 400 });
    }

    const profitAmount = effectivePnl;

    const newBalance = user.balance + profitAmount;
    db.prepare('UPDATE users SET balance = ? WHERE id = ?').run(newBalance, user.id);

    // Reset position: avg_price becomes current market price, clear any override
    db.prepare('UPDATE positions SET avg_price = ?, pnl_override = NULL WHERE id = ?')
      .run(currentPrice, position.id);

    db.prepare(`
      INSERT INTO orders (user_id, symbol, side, quantity, price, profit_amount, status)
      VALUES (?, ?, 'PROFIT_SAVE', ?, ?, ?, 'SAVED')
    `).run(user.id, position.symbol, position.quantity, currentPrice, profitAmount);

    db.prepare(`
      INSERT INTO admin_adjustments
      (admin_id, user_id, position_id, symbol, old_pnl_override, new_pnl_override, note)
      VALUES (?, ?, ?, ?, ?, NULL, ?)
    `).run(
      payload.userId,
      user.id,
      position.id,
      position.symbol,
      effectivePnl,
      note || 'Profit saved'
    );

    return NextResponse.json({
      success: true,
      message: `Saved $${profitAmount.toFixed(2)} profit from ${position.symbol} — new balance: $${newBalance.toFixed(2)}`,
      amountSaved: profitAmount,
      newBalance,
    });
  } catch (error) {
    console.error('Save profit error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}