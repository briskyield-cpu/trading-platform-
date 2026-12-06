'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import PriceChart from '@/components/PriceChart';
import AssetIcon from '@/components/AssetIcon';
import { Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

const ASSETS = [
  { group: 'Stocks', symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
  { group: 'Stocks', symbol: 'MSFT', name: 'Microsoft', type: 'stock' },
  { group: 'Stocks', symbol: 'TSLA', name: 'Tesla', type: 'stock' },
  { group: 'Stocks', symbol: 'GOOGL', name: 'Google', type: 'stock' },
  { group: 'Stocks', symbol: 'AMZN', name: 'Amazon', type: 'stock' },
  { group: 'Stocks', symbol: 'NVDA', name: 'NVIDIA', type: 'stock' },
  { group: 'Stocks', symbol: 'META', name: 'Meta Platforms', type: 'stock' },
  { group: 'Stocks', symbol: 'NFLX', name: 'Netflix', type: 'stock' },
  { group: 'Stocks', symbol: 'AMD', name: 'AMD', type: 'stock' },
  { group: 'Stocks', symbol: 'INTC', name: 'Intel', type: 'stock' },
  { group: 'Stocks', symbol: 'JPM', name: 'JPMorgan Chase', type: 'stock' },
  { group: 'Stocks', symbol: 'V', name: 'Visa', type: 'stock' },
  { group: 'Crypto', symbol: 'BTC/USD', name: 'Bitcoin', type: 'crypto' },
  { group: 'Crypto', symbol: 'ETH/USD', name: 'Ethereum', type: 'crypto' },
  { group: 'Crypto', symbol: 'SOL/USD', name: 'Solana', type: 'crypto' },
  { group: 'Crypto', symbol: 'XRP/USD', name: 'XRP', type: 'crypto' },
  { group: 'Crypto', symbol: 'ADA/USD', name: 'Cardano', type: 'crypto' },
  { group: 'Crypto', symbol: 'DOGE/USD', name: 'Dogecoin', type: 'crypto' },
  { group: 'Crypto', symbol: 'MATIC/USD', name: 'Polygon', type: 'crypto' },
  { group: 'Crypto', symbol: 'DOT/USD', name: 'Polkadot', type: 'crypto' },
  { group: 'Crypto', symbol: 'LINK/USD', name: 'Chainlink', type: 'crypto' },
  { group: 'Forex', symbol: 'EUR/USD', name: 'Euro / US Dollar', type: 'forex' },
  { group: 'Forex', symbol: 'GBP/USD', name: 'Pound / US Dollar', type: 'forex' },
  { group: 'Forex', symbol: 'USD/JPY', name: 'Dollar / Yen', type: 'forex' },
  { group: 'Forex', symbol: 'AUD/USD', name: 'Aussie / US Dollar', type: 'forex' },
  { group: 'Forex', symbol: 'USD/CAD', name: 'Dollar / Canadian', type: 'forex' },
  { group: 'Forex', symbol: 'USD/CHF', name: 'Dollar / Swiss Franc', type: 'forex' },
  { group: 'Forex', symbol: 'NZD/USD', name: 'Kiwi / US Dollar', type: 'forex' },
  { group: 'Forex', symbol: 'EUR/GBP', name: 'Euro / Pound', type: 'forex' },
  { group: 'Forex', symbol: 'EUR/JPY', name: 'Euro / Yen', type: 'forex' },
];

const TIMEFRAMES = [
  { value: '1h', label: '1H' },
  { value: '4h', label: '4H' },
  { value: '1d', label: '1D' },
];

const COMMISSION_RATE = 0.005;
const CANDLE_CACHE_MS = 60 * 1000;
const candleCache = new Map();

function AssetDropdown({ selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  const q = search.trim().toLowerCase();
  const filtered = q
    ? ASSETS.filter(
        (a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
      )
    : ASSETS;

  const groups = ['Stocks', 'Crypto', 'Forex'];
  const grouped = groups
    .map((g) => ({ group: g, items: filtered.filter((a) => a.group === g) }))
    .filter((g) => g.items.length > 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 hover:border-gray-600 focus:border-blue-600 focus:outline-none transition flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <AssetIcon symbol={selected.symbol} type={selected.type} size={28} />
          <div className="text-left">
            <p className="font-semibold text-sm">{selected.symbol}</p>
            <p className="text-gray-500 text-xs">{selected.name}</p>
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg shadow-2xl z-30 max-h-96 overflow-hidden flex flex-col">
          <div className="p-2 border-b border-gray-800">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol or name..."
              autoFocus
              className="w-full p-2 rounded-md bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition"
            />
          </div>

          <div className="overflow-y-auto">
            {grouped.length === 0 ? (
              <p className="px-4 py-6 text-center text-gray-500 text-sm">No assets match "{search}"</p>
            ) : (
              grouped.map(({ group, items }) => (
                <div key={group}>
                  <p className="px-4 py-2 text-[10px] uppercase tracking-widest text-gray-500 bg-gray-950/50 sticky top-0">
                    {group}
                  </p>
                  {items.map((a) => (
                    <button
                      key={a.symbol}
                      type="button"
                      onClick={() => {
                        onSelect(a);
                        setOpen(false);
                      }}
                      className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-gray-800 transition text-left ${
                        a.symbol === selected.symbol ? 'bg-gray-800/70' : ''
                      }`}
                    >
                      <AssetIcon symbol={a.symbol} type={a.type} size={24} />
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">{a.symbol}</p>
                        <p className="text-gray-500 text-xs truncate">{a.name}</p>
                      </div>
                      {a.symbol === selected.symbol && (
                        <svg className="w-4 h-4 text-blue-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TradePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [selected, setSelected] = useState(ASSETS[0]);
  const [price, setPrice] = useState(null);
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceDelayed, setPriceDelayed] = useState(false);
  const [candles, setCandles] = useState([]);
  const [candlesLoading, setCandlesLoading] = useState(false);
  const [intervalUnavailable, setIntervalUnavailable] = useState(null);
  const [timeframe, setTimeframe] = useState('1h');
  const [quantity, setQuantity] = useState('');
  const [side, setSide] = useState('BUY');
  const [orderMode, setOrderMode] = useState('market');
  const [triggerPrice, setTriggerPrice] = useState('');
  const [placing, setPlacing] = useState(false);
  const [positions, setPositions] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);

  async function loadUser() {
    const res = await fetch('/api/me');
    if (!res.ok) {
      router.push('/login');
      return;
    }
    const data = await res.json();
    setUser(data.user);
  }

  async function loadPositions() {
    const res = await fetch('/api/positions');
    if (res.ok) {
      const data = await res.json();
      setPositions(data.positions || []);
    }
  }

  async function loadPendingOrders() {
    const res = await fetch('/api/orders/pending');
    if (res.ok) {
      const data = await res.json();
      setPendingOrders(data.orders || []);
    }
  }

  async function checkPendingOrders() {
    try {
      const res = await fetch('/api/orders/check-pending', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.triggered && data.triggered.length > 0) {
          data.triggered.forEach((t) => {
            toast(`Limit order triggered: ${t.side} ${t.symbol} @ $${t.price}`, 'success');
          });
          await loadUser();
          await loadPositions();
          await loadPendingOrders();
        }
      }
    } catch {
      // silent
    }
  }

  async function loadPrice(asset) {
    setPriceLoading(true);
    setPrice(null);
    setPriceDelayed(false);
    try {
      const res = await fetch(`/api/price?symbol=${encodeURIComponent(asset.symbol)}&type=${asset.type}`);
      const data = await res.json();
      if (res.ok) {
        setPrice(data.price);
        setPriceDelayed(data.delayed === true);
      } else {
        toast(data.error || 'Could not load price', 'error');
      }
    } catch {
      toast('Could not load price', 'error');
    }
    setPriceLoading(false);
  }

  async function loadCandles(asset, tf) {
    const cacheKey = `${asset.symbol}:${tf}`;
    const cached = candleCache.get(cacheKey);

    if (cached && Date.now() - cached.time < CANDLE_CACHE_MS) {
      if (cached.unavailable) {
        setIntervalUnavailable(cached.message);
        setCandles([]);
      } else {
        setIntervalUnavailable(null);
        setCandles(cached.candles);
      }
      return;
    }

    setCandlesLoading(true);
    setCandles([]);
    setIntervalUnavailable(null);

    try {
      const res = await fetch(
        `/api/candles?symbol=${encodeURIComponent(asset.symbol)}&type=${asset.type}&interval=${tf}`
      );
      const data = await res.json();

      if (data.intervalAvailable === false) {
        const msg = data.message || `${tf.toUpperCase()} candles are not available.`;
        setIntervalUnavailable(msg);
        setCandles([]);
        candleCache.set(cacheKey, { unavailable: true, message: msg, time: Date.now() });
      } else if (res.ok && data.candles) {
        setCandles(data.candles);
        candleCache.set(cacheKey, { candles: data.candles, time: Date.now() });
      }
    } catch {
      // silent
    }
    setCandlesLoading(false);
  }

  useEffect(() => {
    (async () => {
      await loadUser();
      await loadPositions();
      await loadPendingOrders();
      await checkPendingOrders();
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
       const interval = setInterval(() => {
      checkPendingOrders();
    }, 15000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    loadPrice(selected);
    setTriggerPrice('');
  }, [selected]);

  useEffect(() => {
    loadCandles(selected, timeframe);
  }, [selected, timeframe]);

  async function handleOrder(e) {
    e.preventDefault();

    const qty = parseFloat(quantity);
    if (!qty || qty <= 0) {
      toast('Enter a valid quantity', 'error');
      return;
    }

        if (orderMode !== 'market') {
      const tp = parseFloat(triggerPrice);
      if (!tp || tp <= 0) {
        toast('Enter a valid trigger price', 'error');
        return;
      }

      setPlacing(true);
      const res = await fetch('/api/orders/limit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
          symbol: selected.symbol,
          type: selected.type,
          side,
          quantity: qty,
          triggerPrice: tp,
          orderType: orderMode,
        }),
      });
      const data = await res.json();
      setPlacing(false);

      if (!res.ok) {
        toast(data.error || 'Limit order failed', 'error');
        return;
      }

      toast(`Limit order placed: ${side} ${qty} ${selected.symbol} @ $${tp}`, 'success');
      setQuantity('');
      setTriggerPrice('');
      await loadPendingOrders();
      return;
    }

    if (!price) {
      toast('Price not loaded yet', 'error');
      return;
    }

    setPlacing(true);

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: selected.symbol,
        type: selected.type,
        side,
        quantity: qty,
        price,
      }),
    });

    const data = await res.json();
    setPlacing(false);

    if (!res.ok) {
      toast(data.error || 'Order failed', 'error');
      return;
    }

    const fee = data.commission ? ` (fee: $${data.commission.toFixed(2)})` : '';
    toast(`${side === 'BUY' ? 'Bought' : 'Sold'} ${qty} ${selected.symbol} at $${price}${fee}`, 'success');
    setQuantity('');
    loadUser();
    loadPositions();
  }

  async function cancelOrder(orderId) {
    const res = await fetch('/api/orders/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    if (res.ok) {
      toast('Order cancelled', 'success');
      await loadPendingOrders();
    } else {
      const data = await res.json();
      toast(data.error || 'Cancel failed', 'error');
    }
  }

  const qtyNum = parseFloat(quantity) || 0;
  const subtotal = price && qtyNum > 0 ? price * qtyNum : 0;
  const commission = subtotal * COMMISSION_RATE;
  const totalCost = side === 'BUY' ? subtotal + commission : subtotal - commission;
  const cashAfter = user ? (side === 'BUY' ? user.balance - totalCost : user.balance + totalCost) : 0;
  const currentPosition = positions.find((p) => p.symbol === selected.symbol);
  const remainingShares = side === 'SELL' && currentPosition
    ? Math.max(0, currentPosition.quantity - qtyNum)
    : null;
  const canAfford = side === 'BUY' ? (user ? totalCost <= user.balance : true) : true;
  const canSell = side === 'SELL'
    ? (currentPosition ? qtyNum <= currentPosition.quantity && qtyNum > 0 : false)
    : true;

  function fmtMoney(n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-950">
        <div className="bg-gray-900 border-b border-gray-800 px-6 py-3">
          <div className="max-w-7xl mx-auto h-10" />
        </div>
        <main className="p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <Skeleton className="h-3 w-24 mb-2" />
              <Skeleton className="h-12 w-full" />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <div className="flex justify-between mb-4">
                <div>
                  <Skeleton className="h-6 w-24 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-8 w-28" />
              </div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 h-fit">
            <Skeleton className="h-6 w-32 mb-4" />
            <Skeleton className="h-10 w-full mb-4" />
            <Skeleton className="h-12 w-full mb-4" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-12 w-full" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={user} />

      <main className="p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-lg shadow-black/20">
            <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Select Asset</label>
            <AssetDropdown selected={selected} onSelect={setSelected} />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <AssetIcon symbol={selected.symbol} type={selected.type} size={40} />
                <div>
                  <h2 className="text-xl font-bold text-white">{selected.symbol}</h2>
                  <p className="text-gray-500 text-sm">{selected.name}</p>
                </div>
              </div>
              <div className="text-right">
                {priceLoading ? (
                  <p className="text-gray-500 text-sm">Loading...</p>
                ) : price ? (
                  <>
                    <div className="flex items-center justify-end gap-2 mb-1">
                      {priceDelayed ? (
                        <>
                          <span className="inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-semibold">Delayed</span>
                        </>
                      ) : (
                        <>
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
                          </span>
                          <span className="text-[10px] uppercase tracking-widest text-green-400 font-semibold">Live Market</span>
                        </>
                      )}
                    </div>
                    <p className="text-3xl font-bold text-white font-mono tracking-tight">${price}</p>
                  </>
                ) : (
                  <p className="text-gray-600 text-sm">No price</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 mb-4">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.value}
                  onClick={() => setTimeframe(tf.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    timeframe === tf.value
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-500 hover:text-white hover:bg-gray-800/50'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="rounded-lg overflow-hidden">
              {intervalUnavailable ? (
                <div className="h-[400px] flex flex-col items-center justify-center border border-gray-800 rounded-lg bg-gray-900/50 px-6 text-center">
                  <p className="text-yellow-400 text-sm font-semibold mb-2">
                    {timeframe.toUpperCase()} timeframe unavailable
                  </p>
                  <p className="text-gray-500 text-sm max-w-sm">{intervalUnavailable}</p>
                  <p className="text-gray-600 text-xs mt-3">
                    Please wait a moment and try again, or switch timeframe.
                  </p>
                </div>
              ) : (
                <PriceChart candles={candles} loading={candlesLoading} />
              )}
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
            <h3 className="text-lg font-semibold text-white mb-4">Your Positions</h3>
            {positions.length === 0 ? (
              <p className="text-gray-400 text-sm">No open positions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                      <th className="py-3 pr-4 font-medium">Symbol</th>
                      <th className="py-3 pr-4 font-medium text-right">Quantity</th>
                      <th className="py-3 font-medium text-right">Avg Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((p) => (
                      <tr key={p.symbol} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                        <td className="py-3 pr-4 text-white font-semibold">
                          <div className="flex items-center gap-2">
                            <AssetIcon symbol={p.symbol} type={p.type} size={20} />
                            <span>{p.symbol}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-gray-300 font-mono text-right">{p.quantity}</td>
                        <td className="py-3 text-gray-300 font-mono text-right">${p.avg_price.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
            <h3 className="text-lg font-semibold text-white mb-4">My Open Orders</h3>
            {pendingOrders.length === 0 ? (
              <p className="text-gray-400 text-sm">No open limit orders.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                      <th className="py-3 pr-4 font-medium">Symbol</th>
                      <th className="py-3 pr-4 font-medium">Side</th>
                      <th className="py-3 pr-4 font-medium text-right">Qty</th>
                      <th className="py-3 pr-4 font-medium text-right">Trigger</th>
                      <th className="py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingOrders.map((o) => (
                      <tr key={o.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                        <td className="py-3 pr-4 text-white font-semibold">
                          <div className="flex items-center gap-2">
                            <AssetIcon symbol={o.symbol} type={o.type} size={20} />
                            <span>{o.symbol}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`text-xs font-bold px-2 py-1 rounded ${
                            o.side === 'BUY' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            {o.side}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-gray-300 font-mono text-right">{o.quantity}</td>
                        <td className="py-3 pr-4 text-amber-400 font-mono text-right">${Number(o.trigger_price).toFixed(2)}</td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => cancelOrder(o.id)}
                            className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 h-fit lg:sticky lg:top-24 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-4">Place Order</h3>

                   <div className="grid grid-cols-4 gap-1 mb-3 p-1 bg-gray-800 rounded-lg">
            {[
              { value: 'market', label: 'Market' },
              { value: 'limit', label: 'Limit' },
              { value: 'stop_loss', label: 'Stop' },
              { value: 'take_profit', label: 'Take' },
            ].map((m) => (
              <button
                key={m.value}
                onClick={() => {
                  setOrderMode(m.value);
                  if (m.value === 'stop_loss' || m.value === 'take_profit') {
                    setSide('SELL');
                  }
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition ${
                  orderMode === m.value ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

                    <div className="grid grid-cols-2 gap-2 mb-5">
            <button
              onClick={() => {
                if (orderMode === 'stop_loss' || orderMode === 'take_profit') return;
                setSide('BUY');
              }}
              disabled={orderMode === 'stop_loss' || orderMode === 'take_profit'}
              className={`py-2.5 rounded-lg font-semibold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed ${
                side === 'BUY'
                  ? 'bg-green-600 text-white shadow-lg shadow-green-600/20'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setSide('SELL')}
              className={`py-2.5 rounded-lg font-semibold text-sm transition ${
                side === 'SELL'
                  ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              Sell
            </button>
          </div>

          <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Quantity</label>
          <input
            type="number"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-4 transition font-mono"
            placeholder="0.00"
          />

                    {orderMode !== 'market' && (
            <>
              <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">
                Trigger Price (USD)
              </label>
              <input
                type="number"
                step="any"
                value={triggerPrice}
                onChange={(e) => setTriggerPrice(e.target.value)}
                className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-2 transition font-mono"
                placeholder={price ? price : '0.00'}
              />
              <p className="text-gray-500 text-xs mb-4">
                {orderMode === 'limit' && `Executes when market price ${side === 'BUY' ? 'drops to or below' : 'rises to or above'} this value.`}
                {orderMode === 'stop_loss' && 'Auto-sells when market price drops to or below this value (protects against losses).'}
                {orderMode === 'take_profit' && 'Auto-sells when market price rises to or above this value (locks in gains).'}
                {price && ` Current: $${price}`}
              </p>
            </>
          )}

          {orderMode === 'market' && qtyNum > 0 && price && (
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Subtotal</span>
                <span className="text-white font-mono font-semibold">{fmtMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Commission (0.5%)</span>
                <span className="text-amber-400 font-mono font-semibold">{fmtMoney(commission)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-700">
                <span className="text-gray-300 font-semibold">
                  {side === 'BUY' ? 'Total Cost' : 'Net Proceeds'}
                </span>
                <span className="text-white font-mono font-bold">{fmtMoney(totalCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Cash After Trade</span>
                <span className={`font-mono font-semibold ${cashAfter < 0 ? 'text-red-400' : 'text-white'}`}>
                  {fmtMoney(cashAfter)}
                </span>
              </div>
              {remainingShares !== null && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Remaining Shares</span>
                  <span className="text-white font-mono font-semibold">
                    {remainingShares.toFixed(4).replace(/\.?0+$/, '')}
                  </span>
                </div>
              )}
            </div>
          )}

          {orderMode === 'market' && side === 'BUY' && qtyNum > 0 && !canAfford && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-2.5 rounded-lg mb-4 text-xs">
              Insufficient balance — you need {fmtMoney(totalCost)} but have {fmtMoney(user.balance)}.
            </div>
          )}

          {orderMode === 'market' && side === 'SELL' && qtyNum > 0 && !canSell && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-2.5 rounded-lg mb-4 text-xs">
              {currentPosition
                ? `Insufficient position — you hold ${currentPosition.quantity}.`
                : `You don't hold any ${selected.symbol}.`}
            </div>
          )}

          <button
            onClick={handleOrder}
            disabled={
              placing ||
              (orderMode === 'market' && !price) ||
              (orderMode === 'market' && side === 'BUY' && !canAfford) ||
              (orderMode === 'market' && side === 'SELL' && !canSell)
            }
            className={`w-full py-3 rounded-lg font-semibold text-white transition disabled:opacity-50 ${
              side === 'BUY'
                ? 'bg-green-600 hover:bg-green-500 shadow-lg shadow-green-600/20'
                : 'bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/20'
            }`}
          >
                       {placing
              ? 'Placing...'
              : orderMode === 'market'
              ? `${side === 'BUY' ? 'Buy' : 'Sell'} ${selected.symbol}`
              : orderMode === 'limit'
              ? `Place Limit ${side === 'BUY' ? 'Buy' : 'Sell'}`
              : orderMode === 'stop_loss'
              ? 'Place Stop-Loss'
              : 'Place Take-Profit'}
          </button>
        </div>
      </main>
    </div>
  );
}