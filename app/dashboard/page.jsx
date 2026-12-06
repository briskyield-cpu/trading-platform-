'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import AssetIcon from '@/components/AssetIcon';
import { SkeletonCard, SkeletonRow } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';

function Icon({ name, className = 'w-5 h-5' }) {
  const paths = {
    wallet: (
      <>
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
        <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
        <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 4 4 5-5" />
      </>
    ),
    trending: (
      <>
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
        <polyline points="16 7 22 7 22 13" />
      </>
    ),
    bank: (
      <>
        <line x1="3" y1="22" x2="21" y2="22" />
        <line x1="6" y1="18" x2="6" y2="11" />
        <line x1="10" y1="18" x2="10" y2="11" />
        <line x1="14" y1="18" x2="14" y2="11" />
        <line x1="18" y1="18" x2="18" y2="11" />
        <polygon points="12 2 20 7 4 7" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </>
    ),
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [orders, setOrders] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [savedProfit, setSavedProfit] = useState(0);
  const [loading, setLoading] = useState(true);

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
            toast(`Order triggered: ${t.side} ${t.symbol} @ $${t.price}`, 'success');
          });
          return true;
        }
      }
    } catch {
      // silent
    }
    return false;
  }

  async function loadData() {
    const meRes = await fetch('/api/me');
    if (!meRes.ok) {
      router.push('/login');
      return;
    }
    const meData = await meRes.json();
    setUser(meData.user);

    const pRes = await fetch('/api/portfolio');
    if (pRes.ok) {
      const pData = await pRes.json();
      setPortfolio(pData);
    } else {
      setPortfolio({ positions: [], totals: { value: 0, cost: 0, pnl: 0, pnl_percent: 0 } });
    }

    const hRes = await fetch('/api/orders/history');
    if (hRes.ok) {
      const hData = await hRes.json();
      setOrders(hData.orders || []);
    }

    const profitRes = await fetch('/api/saved-profit');
    if (profitRes.ok) {
      const profitData = await profitRes.json();
      setSavedProfit(profitData.mySavedProfit || 0);
    }

    await loadPendingOrders();

    const anyTriggered = await checkPendingOrders();
    if (anyTriggered) {
      const me2 = await fetch('/api/me');
      if (me2.ok) {
        const d = await me2.json();
        setUser(d.user);
      }
      const p2 = await fetch('/api/portfolio');
      if (p2.ok) {
        const d = await p2.json();
        setPortfolio(d);
      }
      const h2 = await fetch('/api/orders/history');
      if (h2.ok) {
        const d = await h2.json();
        setOrders(d.orders || []);
      }
      await loadPendingOrders();
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950">
        <div className="bg-gray-900 border-b border-gray-800 px-6 py-3">
          <div className="max-w-7xl mx-auto h-10" />
        </div>
        <main className="p-6 max-w-6xl mx-auto">
          <div className="mb-8">
            <div className="animate-pulse rounded bg-gray-800 h-7 w-56 mb-2" />
            <div className="animate-pulse rounded bg-gray-800 h-4 w-72" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
            <div className="animate-pulse rounded bg-gray-800 h-5 w-40 mb-4" />
            <table className="w-full">
              <tbody>
                <SkeletonRow cols={8} />
                <SkeletonRow cols={8} />
              </tbody>
            </table>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="animate-pulse rounded bg-gray-800 h-5 w-40 mb-4" />
            <table className="w-full">
              <tbody>
                <SkeletonRow cols={7} />
                <SkeletonRow cols={7} />
                <SkeletonRow cols={7} />
              </tbody>
            </table>
          </div>
        </main>
      </div>
    );
  }

  const totals = portfolio?.totals || { value: 0, cost: 0, pnl: 0, pnl_percent: 0 };
  const positions = portfolio?.positions || [];

  function fmt(n) {
    return '$' + Number(n).toFixed(2);
  }

  function pnlColor(n) {
    if (n > 0) return 'text-green-500';
    if (n < 0) return 'text-red-500';
    return 'text-gray-400';
  }

  function fmtDate(s) {
    return new Date(s).toLocaleString();
  }

  function sideBadge(side) {
    if (side === 'BUY') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">BUY</span>;
    }
    if (side === 'SELL') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-red-500/10 text-red-400">SELL</span>;
    }
    if (side === 'PROFIT_SAVE') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-amber-500/10 text-amber-400">PROFIT SAVED</span>;
    }
    return <span className="text-xs text-gray-500">{side}</span>;
  }

  function orderTypeBadge(type) {
    if (type === 'limit') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400">LIMIT</span>;
    }
    if (type === 'stop_loss') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-red-500/10 text-red-400">STOP</span>;
    }
    if (type === 'take_profit') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">TAKE</span>;
    }
    return <span className="text-xs text-gray-500">{type}</span>;
  }

  function orderTotal(o) {
    if (o.side === 'PROFIT_SAVE') {
      if (o.profit_amount !== null && o.profit_amount !== undefined) {
        return fmt(o.profit_amount);
      }
      return '—';
    }
    return fmt(o.quantity * o.price);
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={user} />

      <main className="p-6 max-w-6xl mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-1">Welcome, {user.full_name}</h2>
          <p className="text-gray-400 text-sm">{user.email}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20 hover:border-gray-700 transition">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Cash Balance</p>
              <div className="text-blue-400">
                <Icon name="wallet" className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white font-mono tracking-tight">{fmt(user.balance)}</p>
            <p className="text-xs text-gray-500 mt-2">Available for trading</p>
          </div>

          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20 hover:border-gray-700 transition">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Portfolio Value</p>
              <div className="text-cyan-400">
                <Icon name="bank" className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-white font-mono tracking-tight">{fmt(totals.value)}</p>
            <p className="text-xs text-gray-500 mt-2">{positions.length} open position{positions.length === 1 ? '' : 's'}</p>
          </div>

          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20 hover:border-gray-700 transition">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Total P&L</p>
              <div className={pnlColor(totals.pnl)}>
                <Icon name="trending" className="w-4 h-4" />
              </div>
            </div>
            <p className={`text-3xl font-bold font-mono tracking-tight ${pnlColor(totals.pnl)}`}>
              {totals.pnl >= 0 ? '+' : ''}{fmt(totals.pnl)}
            </p>
            <p className={`text-xs mt-2 ${pnlColor(totals.pnl)}`}>
              {totals.pnl_percent >= 0 ? '+' : ''}{totals.pnl_percent.toFixed(2)}% return
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20 hover:border-gray-700 transition">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Saved Profit</p>
              <div className="text-amber-400">
                <Icon name="chart" className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-amber-400 font-mono tracking-tight">{fmt(savedProfit)}</p>
            <p className="text-xs text-gray-500 mt-2">Locked in — unaffected by market moves</p>
          </div>

          <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20 hover:border-gray-700 transition">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Account Type</p>
              <div className="text-gray-400">
                <Icon name="shield" className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white tracking-tight">{user.is_admin === 1 ? 'Admin' : 'Trader'}</p>
            <p className="text-xs text-gray-500 mt-2">
              {user.kyc_tier >= 1 ? 'KYC Verified · Full withdrawal access' : 'KYC: Not verified'}
            </p>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-4">Open Positions</h3>

          {positions.length === 0 ? (
            <p className="text-gray-400 text-sm">
              No open positions yet. Go to <a href="/trade" className="text-blue-400 hover:text-blue-300">Trade</a> to place your first order.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="py-3 pr-4 font-medium">Symbol</th>
                    <th className="py-3 pr-4 font-medium">Type</th>
                    <th className="py-3 pr-4 font-medium text-right">Qty</th>
                    <th className="py-3 pr-4 font-medium text-right">Avg Price</th>
                    <th className="py-3 pr-4 font-medium text-right">Current</th>
                    <th className="py-3 pr-4 font-medium text-right">Value</th>
                    <th className="py-3 pr-4 font-medium text-right">P&L</th>
                    <th className="py-3 font-medium text-right">P&L %</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((p) => (
                    <tr key={p.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                      <td className="py-3 pr-4 text-white font-semibold">
                        <div className="flex items-center gap-2">
                          <AssetIcon symbol={p.symbol} type={p.type} size={20} />
                          <span>{p.symbol}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-gray-400 capitalize text-xs">{p.type}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{p.quantity}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{fmt(p.avg_price)}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">
                        {p.price_available ? fmt(p.current_price) : <span className="text-gray-600">—</span>}
                      </td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{fmt(p.value)}</td>
                      <td className={`py-3 pr-4 font-semibold font-mono text-right ${pnlColor(p.pnl)}`}>
                        {p.pnl >= 0 ? '+' : ''}{fmt(p.pnl)}
                      </td>
                      <td className={`py-3 font-semibold font-mono text-right ${pnlColor(p.pnl)}`}>
                        {p.pnl_percent >= 0 ? '+' : ''}{p.pnl_percent.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {pendingOrders.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Pending Orders</h3>
              <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/10 text-yellow-400">
                {pendingOrders.length} OPEN
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="py-3 pr-4 font-medium">Symbol</th>
                    <th className="py-3 pr-4 font-medium">Side</th>
                    <th className="py-3 pr-4 font-medium">Type</th>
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
                      <td className="py-3 pr-4">{sideBadge(o.side)}</td>
                      <td className="py-3 pr-4">{orderTypeBadge(o.order_type)}</td>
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
          </div>
        )}

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-4">Trade History</h3>

          {orders.length === 0 ? (
            <p className="text-gray-400 text-sm">No trades yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Symbol</th>
                    <th className="py-3 pr-4 font-medium">Side</th>
                    <th className="py-3 pr-4 font-medium text-right">Qty</th>
                    <th className="py-3 pr-4 font-medium text-right">Price</th>
                    <th className="py-3 pr-4 font-medium text-right">Total</th>
                    <th className="py-3 pr-4 font-medium text-right">Fee</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                      <td className="py-3 pr-4 text-gray-400 text-xs">{fmtDate(o.created_at)}</td>
                      <td className="py-3 pr-4 text-white font-semibold">{o.symbol}</td>
                      <td className="py-3 pr-4">{sideBadge(o.side)}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{o.quantity}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{fmt(o.price)}</td>
                      <td className="py-3 pr-4 text-gray-300 font-mono text-right">{orderTotal(o)}</td>
                      <td className="py-3 pr-4 text-amber-400 font-mono text-xs text-right">
                        {o.commission && o.commission > 0 ? fmt(o.commission) : '—'}
                      </td>
                      <td className="py-3">
                        <span className="text-xs text-gray-500">{o.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}