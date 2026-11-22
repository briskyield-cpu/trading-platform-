'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import AssetIcon from '@/components/AssetIcon';
import { useToast } from '@/components/Toast';

export default function AdminPage() {
  const router = useRouter();
  const toast = useToast();

  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [pending, setPending] = useState([]);
  const [positions, setPositions] = useState([]);
  const [kycDocs, setKycDocs] = useState([]);
  const [amounts, setAmounts] = useState({});
  const [pnlInputs, setPnlInputs] = useState({});
  const [savingProfit, setSavingProfit] = useState(null);
  const [adjustingPnl, setAdjustingPnl] = useState(null);
  const [creditingUser, setCreditingUser] = useState(null);
  const [reviewingTx, setReviewingTx] = useState(null);
  const [reviewingKyc, setReviewingKyc] = useState(null);
  const [kycNotes, setKycNotes] = useState({});
  const [loading, setLoading] = useState(true);

  async function loadData() {
    const meRes = await fetch('/api/me');
    if (!meRes.ok) {
      router.push('/login');
      return;
    }
    const meData = await meRes.json();

    if (meData.user.is_admin !== 1) {
      router.push('/dashboard');
      return;
    }

    setMe(meData.user);

    const usersRes = await fetch('/api/admin/users');
    const usersData = await usersRes.json();
    setUsers(usersData.users || []);

    const txRes = await fetch('/api/admin/transactions');
    if (txRes.ok) {
      const txData = await txRes.json();
      setPending(txData.transactions || []);
    }

    const posRes = await fetch('/api/admin/positions/list');
    if (posRes.ok) {
      const posData = await posRes.json();
      setPositions(posData.positions || []);
    }

    const kycRes = await fetch('/api/admin/kyc/list');
    if (kycRes.ok) {
      const kycData = await kycRes.json();
      setKycDocs(kycData.documents || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function creditUser(userId, action) {
    if (creditingUser) return;
    const amount = parseFloat(amounts[userId] || '0');
    if (!amount || amount <= 0) {
      toast('Enter a valid amount first', 'error');
      return;
    }

    setCreditingUser(userId + ':' + action);

    const res = await fetch('/api/admin/credit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, amount, action }),
    });

    const data = await res.json();
    setCreditingUser(null);

    if (!res.ok) {
      toast(data.error || 'Action failed', 'error');
      return;
    }

    toast(data.message, 'success');
    setAmounts((prev) => ({ ...prev, [userId]: '' }));
    loadData();
  }

  async function reviewTransaction(txId, action) {
    if (reviewingTx) return;
    setReviewingTx(txId);

    const res = await fetch(`/api/admin/transactions/${txId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });

    const data = await res.json();
    setReviewingTx(null);

    if (!res.ok) {
      toast(data.error || 'Action failed', 'error');
      return;
    }

    toast(data.message, 'success');
    loadData();
  }

  async function adjustPnl(positionId, clear = false) {
    if (adjustingPnl) return;
    const raw = pnlInputs[positionId];
    const pnlOverride = clear ? null : raw;

    if (!clear && (raw === undefined || raw === '')) {
      toast('Enter a P&L value first', 'error');
      return;
    }

    setAdjustingPnl(positionId);

    const res = await fetch('/api/admin/positions/adjust', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ positionId, pnlOverride }),
    });

    const data = await res.json();
    setAdjustingPnl(null);

    if (!res.ok) {
      toast(data.error || 'Adjustment failed', 'error');
      return;
    }

    toast(data.message, 'success');
    setPnlInputs((prev) => ({ ...prev, [positionId]: '' }));
    loadData();
  }

  async function saveProfit(positionId) {
    if (savingProfit) return;

    setSavingProfit(positionId);

    try {
      const res = await fetch('/api/admin/positions/save-profit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ positionId, note: 'Profit saved by admin' }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast(data.error || 'Save failed', 'error');
        return;
      }

      toast(data.message, 'success');
      await loadData();
    } catch {
      toast('Save failed — please try again', 'error');
    } finally {
      setSavingProfit(null);
    }
  }

  async function reviewKyc(documentId, action) {
    if (reviewingKyc) return;
    setReviewingKyc(documentId);

    const res = await fetch('/api/admin/kyc/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId, action, note: kycNotes[documentId] || '' }),
    });

    const data = await res.json();
    setReviewingKyc(null);

    if (!res.ok) {
      toast(data.error || 'Action failed', 'error');
      return;
    }

    toast(data.message, 'success');
    setKycNotes((prev) => ({ ...prev, [documentId]: '' }));
    loadData();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  function fmt(n) {
    return '$' + Number(n).toFixed(2);
  }

  function fmtDate(s) {
    return new Date(s).toLocaleString();
  }

  function parseDestination(dest) {
    if (!dest) return null;
    const parts = dest.split('|');
    if (parts[0] === 'CRYPTO') {
      return { kind: 'crypto', asset: parts[1], address: parts[2] };
    }
    if (parts[0] === 'BANK') {
      return { kind: 'bank', bank: parts[1], accountName: parts[2], accountNumber: parts[3] };
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={me} />

      <main className="p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-1">Admin Panel</h2>
          <p className="text-gray-400 text-sm">Review funding, KYC, and manage accounts.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20">
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Total Users</p>
            <p className="text-2xl font-bold text-white">{users.length}</p>
          </div>
          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20">
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Pending Requests</p>
            <p className="text-2xl font-bold text-yellow-400">{pending.length}</p>
          </div>
          <div className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-gray-800 p-6 rounded-xl shadow-lg shadow-black/20">
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Pending KYC</p>
            <p className="text-2xl font-bold text-blue-400">{kycDocs.length}</p>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Pending KYC Documents</h3>
            <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400">
              {kycDocs.length} PENDING
            </span>
          </div>

          {kycDocs.length === 0 ? (
            <p className="text-gray-400 text-sm">No pending KYC documents.</p>
          ) : (
            <div className="space-y-3">
              {kycDocs.map((d) => {
                const isReviewing = reviewingKyc === d.id;
                return (
                  <div key={d.id} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400 uppercase">
                            {d.doc_type.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-gray-500">{fmtDate(d.created_at)}</span>
                        </div>
                        <p className="text-white font-semibold">{d.user_name} <span className="text-gray-500 text-xs">({d.user_email})</span></p>
                        <p className="text-gray-400 text-xs mb-2">Country: {d.user_country}</p>
                        <a
                          href={d.file_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-300 text-sm underline"
                        >
                          Open document ({d.file_name})
                        </a>
                        <input
                          type="text"
                          placeholder="Optional note (e.g. rejection reason)"
                          value={kycNotes[d.id] || ''}
                          onChange={(e) => setKycNotes((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          className="w-full mt-3 p-2 rounded-lg bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => reviewKyc(d.id, 'approve')}
                          disabled={isReviewing}
                          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                          {isReviewing ? '...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => reviewKyc(d.id, 'reject')}
                          disabled={isReviewing}
                          className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Pending Funding Requests</h3>
            <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/10 text-yellow-400">
              {pending.length} PENDING
            </span>
          </div>

          {pending.length === 0 ? (
            <p className="text-gray-400 text-sm">No pending requests.</p>
          ) : (
            <div className="space-y-3">
              {pending.map((t) => {
                const dest = parseDestination(t.destination);
                const isReviewing = reviewingTx === t.id;
                return (
                  <div key={t.id} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold px-2 py-1 rounded ${
                            t.type === 'deposit' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            {t.type.toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">
                            {t.method === 'crypto' ? t.asset + ' (Crypto)' : 'Bank Transfer'}
                          </span>
                        </div>
                        <p className="text-white font-semibold">{t.user_name} <span className="text-gray-500 text-xs">({t.user_email})</span></p>
                        <p className="text-gray-400 text-xs">Balance: {fmt(t.user_balance)} · Requested: <span className="text-white font-semibold">{fmt(t.amount)}</span> · {fmtDate(t.created_at)}</p>

                        {dest && dest.kind === 'crypto' && (
                          <p className="text-gray-500 text-xs mt-2 font-mono break-all">
                            → {dest.asset} address: {dest.address}
                          </p>
                        )}
                        {dest && dest.kind === 'bank' && (
                          <p className="text-gray-500 text-xs mt-2">
                            → {dest.bank} · {dest.accountName} · {dest.accountNumber}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => reviewTransaction(t.id, 'approve')}
                          disabled={isReviewing}
                          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                          {isReviewing ? '...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => reviewTransaction(t.id, 'reject')}
                          disabled={isReviewing}
                          className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-1">Position Adjustments</h3>
          <p className="text-gray-400 text-sm mb-4">
            Override displayed P&L or save positive profit to the user's cash balance.
          </p>

          {positions.length === 0 ? (
            <p className="text-gray-400 text-sm">No open positions across any user.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="py-3 pr-4 font-medium">User</th>
                    <th className="py-3 pr-4 font-medium">Symbol</th>
                    <th className="py-3 pr-4 font-medium text-right">Qty</th>
                    <th className="py-3 pr-4 font-medium text-right">Avg Price</th>
                    <th className="py-3 pr-4 font-medium">Override</th>
                    <th className="py-3 pr-4 font-medium">New P&L</th>
                    <th className="py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((p) => {
                    const hasOverride = p.pnl_override !== null && p.pnl_override !== undefined;
                    const isSaving = savingProfit === p.id;
                    const isAdjusting = adjustingPnl === p.id;
                    return (
                      <tr key={p.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                        <td className="py-3 pr-4">
                          <p className="text-white font-semibold">{p.user_name}</p>
                          <p className="text-gray-500 text-xs">{p.user_email}</p>
                        </td>
                        <td className="py-3 pr-4 text-white font-semibold">
                          <div className="flex items-center gap-2">
                            <AssetIcon symbol={p.symbol} type={p.type} size={20} />
                            <span>{p.symbol}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-gray-300 font-mono text-right">{p.quantity}</td>
                        <td className="py-3 pr-4 text-gray-300 font-mono text-right">{fmt(p.avg_price)}</td>
                        <td className="py-3 pr-4">
                          {hasOverride ? (
                            <span className={`text-xs font-bold px-2 py-1 rounded ${
                              p.pnl_override >= 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {p.pnl_override >= 0 ? '+' : ''}{fmt(p.pnl_override)}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500">None</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            step="any"
                            placeholder="e.g. 500"
                            value={pnlInputs[p.id] || ''}
                            onChange={(e) => setPnlInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="w-28 p-2 rounded-lg bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition font-mono"
                          />
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => adjustPnl(p.id, false)}
                              disabled={isAdjusting}
                              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                            >
                              {isAdjusting ? '...' : 'Set'}
                            </button>
                            {hasOverride && (
                              <button
                                onClick={() => adjustPnl(p.id, true)}
                                disabled={isAdjusting}
                                className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                              >
                                Clear
                              </button>
                            )}
                            <button
                              onClick={() => saveProfit(p.id)}
                              disabled={isSaving || savingProfit !== null}
                              className="bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                            >
                              {isSaving ? 'Saving...' : 'Save Profit'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg shadow-black/20">
          <div className="px-6 py-4 border-b border-gray-800">
            <h3 className="text-lg font-semibold text-white">User Management</h3>
            <p className="text-gray-400 text-sm">Credit or debit funds for any account.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-800/50">
                <tr className="text-gray-500 text-xs uppercase tracking-wide">
                  <th className="p-4 font-medium">Name</th>
                  <th className="p-4 font-medium">Email</th>
                  <th className="p-4 font-medium">Country</th>
                  <th className="p-4 font-medium text-right">Balance</th>
                  <th className="p-4 font-medium text-right">Saved Profit</th>
                  <th className="p-4 font-medium">KYC</th>
                  <th className="p-4 font-medium">Role</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isCrediting = creditingUser === u.id + ':credit';
                  const isDebiting = creditingUser === u.id + ':debit';
                  return (
                    <tr key={u.id} className="border-t border-gray-800/60 hover:bg-gray-800/30 transition">
                      <td className="p-4 text-white text-sm font-semibold">{u.full_name}</td>
                      <td className="p-4 text-gray-400 text-sm">{u.email}</td>
                      <td className="p-4 text-gray-400 text-sm">{u.country}</td>
                      <td className="p-4 text-white text-sm font-semibold font-mono text-right">{fmt(u.balance)}</td>
                      <td className="p-4 text-amber-400 text-sm font-semibold font-mono text-right">{fmt(u.saved_profit || 0)}</td>
                      <td className="p-4">
                        {u.kyc_tier >= 1 ? (
                          <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">VERIFIED</span>
                        ) : (
                          <span className="text-xs font-bold px-2 py-1 rounded bg-gray-700/50 text-gray-400">NONE</span>
                        )}
                      </td>
                      <td className="p-4 text-sm">
                        {u.is_admin === 1 ? (
                          <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400">ADMIN</span>
                        ) : (
                          <span className="text-xs font-bold px-2 py-1 rounded bg-gray-700/50 text-gray-400">TRADER</span>
                        )}
                      </td>
                      <td className="p-4">
                        <input
                          type="number"
                          placeholder="0.00"
                          value={amounts[u.id] || ''}
                          onChange={(e) => setAmounts((prev) => ({ ...prev, [u.id]: e.target.value }))}
                          className="w-24 p-2 rounded-lg bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition font-mono"
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => creditUser(u.id, 'credit')}
                            disabled={creditingUser !== null}
                            className="bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                          >
                            {isCrediting ? '...' : 'Add'}
                          </button>
                          <button
                            onClick={() => creditUser(u.id, 'debit')}
                            disabled={creditingUser !== null}
                            className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                          >
                            {isDebiting ? '...' : 'Remove'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}