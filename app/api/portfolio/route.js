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

export async function GET() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const positions = db.prepare(
      'SELECT id, symbol, type, quantity, avg_price, pnl_override FROM positions WHERE user_id = ? ORDER BY id ASC'
    ).all(payload.userId);

    let totalValue = 0;
    let totalCost = 0;
    let totalPnl = 0;

    const enriched = await Promise.all(
      positions.map(async (p) => {
        const currentPrice = await fetchPrice(p.symbol, p.type);
        const price = currentPrice ?? p.avg_price;
        const value = price * p.quantity;
        const cost = p.avg_price * p.quantity;

        const hasOverride = p.pnl_override !== null && p.pnl_override !== undefined;
        const calculatedPnl = value - cost;
        const pnl = hasOverride ? p.pnl_override : calculatedPnl;
        const pnlPercent = cost > 0 ? (pnl / cost) * 100 : 0;

        totalValue += value;
        totalCost += cost;
        totalPnl += pnl;

        return {
          id: p.id,
          symbol: p.symbol,
          type: p.type,
          quantity: p.quantity,
          avg_price: p.avg_price,
          current_price: price,
          value,
          cost,
          pnl,
          pnl_percent: pnlPercent,
          price_available: currentPrice !== null,
          pnl_adjusted: hasOverride,
        };
      })
    );

    return NextResponse.json({
      positions: enriched,
      totals: {
        value: totalValue,
        cost: totalCost,
        pnl: totalPnl,
        pnl_percent: totalCost > 0 ? (totalPnl / totalCost) * 100 : 0,
      },
    });
  } catch (error) {
    console.error('Portfolio error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}