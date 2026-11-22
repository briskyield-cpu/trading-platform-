import { NextResponse } from 'next/server';

const priceCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol');
    const type = searchParams.get('type');

    if (!symbol || !type) {
      return NextResponse.json({ error: 'Symbol and type are required' }, { status: 400 });
    }

    const cacheKey = `${type}:${symbol}`;

    try {
      const result = await fetchFreshPrice(symbol, type);

      if (result && result.price !== null && result.price !== undefined) {
        priceCache.set(cacheKey, { price: result.price, time: Date.now(), extra: result.extra || {} });
        return NextResponse.json({ ...result, delayed: false });
      }

      throw new Error('No price in response');
    } catch (fetchError) {
      const cached = priceCache.get(cacheKey);

      if (cached) {
        const ageSeconds = Math.floor((Date.now() - cached.time) / 1000);
        return NextResponse.json({
          price: cached.price,
          ...cached.extra,
          delayed: true,
          age_seconds: ageSeconds,
          warning: `Showing last known price from ${ageSeconds}s ago`,
        });
      }

      console.error('Price fetch failed and no cache available:', fetchError.message);
      return NextResponse.json(
        { error: 'Could not load price — please wait a moment and try again' },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error('Price route error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

async function fetchFreshPrice(symbol, type) {
  if (type === 'stock') {
    return await fetchStockPrice(symbol);
  }
  return await fetchFcsPrice(symbol, type);
}

async function fetchStockPrice(symbol) {
  const apiKey = process.env.TWELVE_DATA_KEY;
  if (!apiKey) throw new Error('Twelve Data key missing');

  const url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(symbol)}&apikey=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();

  if (data.status === 'error' || !data.price) {
    throw new Error(data.message || 'Twelve Data error');
  }

  return { price: parseFloat(data.price), symbol, source: 'twelvedata' };
}

async function fetchFcsPrice(symbol, type) {
  const apiKey = process.env.FCS_API_KEY;
  if (!apiKey) throw new Error('FCS key missing');

  const cleanSymbol = symbol.replace('/', '');
  let url;

  if (type === 'forex') {
    url = `https://api-v4.fcsapi.com/forex/latest?symbol=${cleanSymbol}&access_key=${apiKey}`;
  } else if (type === 'crypto') {
    url = `https://api-v4.fcsapi.com/crypto/latest?symbol=${cleanSymbol}T&access_key=${apiKey}`;
  } else {
    throw new Error('Unknown asset type');
  }

  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok || data.status === false) {
    throw new Error(data.msg || 'FCS error');
  }

  const list = Array.isArray(data.response) ? data.response : [data.response];

  let item = list.find((x) => x?.ticker && x.ticker.includes(cleanSymbol) && x.ticker.startsWith('FX:'));
  if (!item) item = list.find((x) => x?.ticker && x.ticker.includes(cleanSymbol));
  if (!item) item = list[0];

  const price = item?.active?.c ?? item?.active?.price ?? item?.c ?? item?.price ?? null;

  if (price === null || price === undefined) {
    throw new Error('Could not parse FCS price');
  }

  return { price: parseFloat(price), symbol: cleanSymbol, ticker: item.ticker };
}