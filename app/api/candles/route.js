import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol');
    const type = searchParams.get('type');
    const interval = searchParams.get('interval') || '1h';

    if (!symbol || !type) {
      return NextResponse.json({ error: 'Symbol and type are required' }, { status: 400 });
    }

    if (type === 'stock') {
      return await getStockCandles(symbol, interval);
    }
    return await getFcsCandles(symbol, type, interval);
  } catch (error) {
    console.error('Candles error:', error);
    return NextResponse.json({ error: 'Failed to fetch candles' }, { status: 500 });
  }
}

async function getStockCandles(symbol, interval) {
  const apiKey = process.env.TWELVE_DATA_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Twelve Data key missing' }, { status: 500 });
  }

  const twelveMap = { '1h': '1h', '4h': '4h', '1d': '1day' };
  const twelveInterval = twelveMap[interval] || '1h';
  const outputSize = interval === '1d' ? 100 : 200;

  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(symbol)}&interval=${twelveInterval}&outputsize=${outputSize}&apikey=${apiKey}`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.status === 'error' || !data.values) {
    return NextResponse.json({ error: data.message || 'Twelve Data error' }, { status: 502 });
  }

  const candles = data.values
    .map((v) => ({
      time: Math.floor(new Date(v.datetime).getTime() / 1000),
      open: parseFloat(v.open),
      high: parseFloat(v.high),
      low: parseFloat(v.low),
      close: parseFloat(v.close),
    }))
    .reverse();

  return NextResponse.json({
    candles,
    source: 'twelvedata',
    requestedInterval: interval,
    intervalAvailable: true,
  });
}

async function getFcsCandles(symbol, type, interval) {
  const apiKey = process.env.FCS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'FCS key missing' }, { status: 500 });
  }

  const cleanSymbol = symbol.replace('/', '');

  const fcsMap = { '1h': '1h', '4h': '4h', '1d': '1d' };
  const fcsPeriod = fcsMap[interval] || '1h';

  let url;
  if (type === 'forex') {
    url = `https://api-v4.fcsapi.com/forex/history?symbol=${cleanSymbol}&period=${fcsPeriod}&access_key=${apiKey}`;
  } else if (type === 'crypto') {
    url = `https://api-v4.fcsapi.com/crypto/history?symbol=${cleanSymbol}T&period=${fcsPeriod}&access_key=${apiKey}`;
  } else {
    return NextResponse.json({ error: 'Unknown type' }, { status: 400 });
  }

  const res = await fetch(url);
  const data = await res.json();

  // Log the real FCS response so we can see exactly why it failed
  console.log(`FCS CANDLES [${type} ${cleanSymbol} ${fcsPeriod}] status=${res.status}`, JSON.stringify(data).slice(0, 500));

  if (!res.ok || data.status === false) {
    return NextResponse.json({
      candles: [],
      source: 'fcs',
      requestedInterval: interval,
      intervalAvailable: false,
      message: `Could not load ${interval.toUpperCase()} candles for ${symbol}. Data provider rejected the request.`,
      debug: data.msg || data.message || 'unknown',
    });
  }

  const raw = data.response || {};
  const candles = Object.entries(raw)
    .map(([timestamp, bar]) => ({
      time: parseInt(timestamp, 10),
      open: parseFloat(bar.o),
      high: parseFloat(bar.h),
      low: parseFloat(bar.l),
      close: parseFloat(bar.c),
    }))
    .sort((a, b) => a.time - b.time);

  if (candles.length === 0) {
    return NextResponse.json({
      candles: [],
      source: 'fcs',
      requestedInterval: interval,
      intervalAvailable: false,
      message: `No ${interval.toUpperCase()} candles returned for ${symbol}.`,
      debug: 'empty response object',
    });
  }

  return NextResponse.json({
    candles,
    source: 'fcs',
    requestedInterval: interval,
    effectiveInterval: fcsPeriod,
    intervalAvailable: true,
  });
}