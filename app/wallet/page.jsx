'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import QRCode from '@/components/QRCode';
import AssetIcon from '@/components/AssetIcon';
import { useToast } from '@/components/Toast';

const CRYPTO_ADDRESSES = {
  BTC: 'bc1q0m3dmn0hy6dvm0gpu4ah8v8kll0fkgrzept047',
  USDT: 'TL9pVGwUj2SeM21U2Zv9RQ2xMhScXSvsGT',
  ETH: '0x663Cceb312A57b4A873D1842dfF10341A29101e6',
};

const CRYPTO_WARNINGS = {
  BTC: 'Send only Bitcoin (BTC) on the Bitcoin network to this address. Sending any other asset will result in permanent loss.',
  USDT: 'Send only Tether (USDT) on the TRC-20 (Tron) network to this address. Sending any other asset or network will result in permanent loss.',
  ETH: 'Send only Ethereum (ETH) on the ERC-20 (Ethereum) network to this address. Sending any other asset or network will result in permanent loss.',
};

const SUPPORT_EMAIL = 'support@briskyieldtrading.com';
const CRYPTO_LIST = ['BTC', 'USDT', 'ETH'];
const AMOUNT_PILLS = [100, 500, 1000, 5000, 10000];
const KYC_THRESHOLD = 10000;

export default function WalletPage() {
  const router = useRouter();
  const toast = useToast();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('deposit');

  const [depositMethod, setDepositMethod] = useState('crypto');
  const [depositAsset, setDepositAsset] = useState('BTC');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositConfirming, setDepositConfirming] = useState(false);
  const [depositSubmitting, setDepositSubmitting] = useState(false);

  const [withdrawMethod, setWithdrawMethod] = useState('crypto');
  const [withdrawAsset, setWithdrawAsset] = useState('BTC');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawBankName, setWithdrawBankName] = useState('');
  const [withdrawAccountName, setWithdrawAccountName] = useState('');
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  async function loadUser() {
    const res = await fetch('/api/me');
    if (!res.ok) {
      router.push('/login');
      return null;
    }
    const data = await res.json();
    setUser(data.user);
    return data.user;
  }

  async function loadHistory() {
    setHistoryLoading(true);
    const res = await fetch('/api/wallet/history');
    if (res.ok) {
      const data = await res.json();
      setHistory(data.transactions || []);
    }
    setHistoryLoading(false);
  }

  useEffect(() => {
    (async () => {
      const u = await loadUser();
      if (u) {
        await loadHistory();
        setLoading(false);
      }
    })();
  }, []);

  async function copyToClipboard(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied to clipboard`, 'success');
    } catch {
      toast('Could not copy — please copy manually', 'error');
    }
  }

  async function submitDeposit(e) {
    e.preventDefault();
    if (!depositConfirming) {
      toast('Tick the confirmation box to proceed', 'error');
      return;
    }
    const amt = parseFloat(depositAmount);
    if (!amt || amt <= 0) {
      toast('Enter a valid amount', 'error');
      return;
    }

    setDepositSubmitting(true);
    const res = await fetch('/api/wallet/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'deposit',
        method: depositMethod,
        asset: depositMethod === 'crypto' ? depositAsset : null,
        amount: amt,
        destination: null,
      }),
    });
    const data = await res.json();
    setDepositSubmitting(false);

    if (!res.ok) {
      toast(data.error || 'Request failed', 'error');
      return;
    }

    toast('Request submitted — awaiting confirmation', 'success');
    setDepositAmount('');
    setDepositConfirming(false);
    await loadHistory();
  }

  async function submitWithdrawal(e) {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount);
    if (!amt || amt <= 0) {
      toast('Enter a valid amount', 'error');
      return;
    }

    let destination = '';
    if (withdrawMethod === 'crypto') {
      if (!withdrawAddress.trim()) {
        toast('Enter your wallet address', 'error');
        return;
      }
      destination = `CRYPTO|${withdrawAsset}|${withdrawAddress.trim()}`;
    } else {
      if (!withdrawBankName.trim() || !withdrawAccountName.trim() || !withdrawAccountNumber.trim()) {
        toast('Fill in all bank details', 'error');
        return;
      }
      destination = `BANK|${withdrawBankName.trim()}|${withdrawAccountName.trim()}|${withdrawAccountNumber.trim()}`;
    }

    setWithdrawSubmitting(true);
    const res = await fetch('/api/wallet/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'withdraw',
        method: withdrawMethod,
        asset: withdrawMethod === 'crypto' ? withdrawAsset : null,
        amount: amt,
        destination,
      }),
    });
    const data = await res.json();
    setWithdrawSubmitting(false);

    if (!res.ok) {
      toast(data.error || 'Request failed', 'error');
      return;
    }

    toast('Withdrawal request submitted — awaiting confirmation', 'success');
    setWithdrawAmount('');
    setWithdrawAddress('');
    setWithdrawBankName('');
    setWithdrawAccountName('');
    setWithdrawAccountNumber('');
    await loadHistory();
  }

  function fmtDate(s) {
    return new Date(s).toLocaleString();
  }

  function statusBadge(status) {
    if (status === 'approved') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">APPROVED</span>;
    }
    if (status === 'rejected') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-red-500/10 text-red-400">REJECTED</span>;
    }
    return <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/10 text-yellow-400">PENDING</span>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const inputClass =
    'w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-2 transition font-mono';
  const labelClass = 'block text-gray-500 text-xs uppercase tracking-wide mb-2';

  function CopyField({ label, value }) {
    return (
      <div className="mb-3">
        <p className="text-gray-500 text-xs mb-1">{label}</p>
        <div className="flex items-center gap-2">
          <p className="flex-1 text-white text-sm font-mono break-all bg-gray-800 p-3 rounded-lg border border-gray-700">
            {value}
          </p>
          <button
            type="button"
            onClick={() => copyToClipboard(value, label)}
            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-3 rounded-lg text-xs font-semibold transition whitespace-nowrap"
          >
            Copy
          </button>
        </div>
      </div>
    );
  }

  function AmountPills({ onSelect }) {
    return (
      <div className="flex flex-wrap gap-2 mb-3">
        {AMOUNT_PILLS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onSelect(v.toString())}
            className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-xs font-semibold border border-gray-700 transition"
          >
            ${v.toLocaleString()}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={user} />

      <main className="p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-1">Wallet</h2>
          <p className="text-gray-400 text-sm">
            Deposit or withdraw funds. Current balance:{' '}
            <span className="text-white font-semibold font-mono">${Number(user.balance).toFixed(2)}</span>
          </p>
        </div>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab('deposit')}
            className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition ${
              tab === 'deposit'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-900 text-gray-400 hover:text-white border border-gray-800'
            }`}
          >
            Deposit
          </button>
          <button
            onClick={() => setTab('withdraw')}
            className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition ${
              tab === 'withdraw'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-900 text-gray-400 hover:text-white border border-gray-800'
            }`}
          >
            Withdraw
          </button>
        </div>

        {tab === 'deposit' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
            <h3 className="text-lg font-semibold text-white mb-4">New Deposit Request</h3>

            <label className={labelClass}>Method</label>
            <div className="grid grid-cols-2 gap-2 mb-5">
              <button
                type="button"
                onClick={() => setDepositMethod('crypto')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition ${
                  depositMethod === 'crypto' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                Crypto
              </button>
              <button
                type="button"
                onClick={() => setDepositMethod('bank')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition ${
                  depositMethod === 'bank' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                Bank Transfer
              </button>
            </div>

            {depositMethod === 'crypto' && (
              <>
                <label className={labelClass}>Asset</label>
                <div className="grid grid-cols-3 gap-2 mb-5">
                  {CRYPTO_LIST.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setDepositAsset(a)}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
                        depositAsset === a ? 'bg-gray-700 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                      }`}
                    >
                      <AssetIcon symbol={`${a}/USD`} type="crypto" size={20} />
                      <span>{a}</span>
                    </button>
                  ))}
                </div>

                <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 p-3 rounded-lg mb-4 text-sm">
                  {CRYPTO_WARNINGS[depositAsset]}
                </div>

                <div className="flex flex-col sm:flex-row items-start gap-4 mb-5">
                  <QRCode value={CRYPTO_ADDRESSES[depositAsset]} size={160} />
                  <div className="flex-1 w-full">
                    <CopyField label={`${depositAsset} Deposit Address`} value={CRYPTO_ADDRESSES[depositAsset]} />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(CRYPTO_ADDRESSES[depositAsset], `${depositAsset} address`)}
                      className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2.5 rounded-lg text-sm font-semibold transition"
                    >
                      Copy Address
                    </button>
                  </div>
                </div>
              </>
            )}

            {depositMethod === 'bank' && (
              <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-5">
                <h4 className="text-white font-semibold mb-2">Bank Transfer Funding</h4>
                <p className="text-gray-300 text-sm leading-relaxed mb-3">
                  To fund your account by bank transfer, contact our support desk to receive your allocated deposit account details. Each client is assigned a dedicated receiving account for verification and reconciliation.
                </p>
                                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new Event('open-chat'));
                    }
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  Open Support Chat
                </button>
              </div>
            )}

            <form onSubmit={submitDeposit}>
              <label className={labelClass}>Amount (USD)</label>
              <AmountPills onSelect={setDepositAmount} />
              <input
                type="number"
                step="any"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="0.00"
                className={`${inputClass} mb-4`}
              />

              <label className="flex items-start gap-3 mb-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={depositConfirming}
                  onChange={(e) => setDepositConfirming(e.target.checked)}
                  className="mt-1 accent-blue-600"
                />
                <span className="text-gray-400 text-sm">
                  I confirm I have made the payment. I understand this is a simulated deposit request and will be reviewed by an administrator.
                </span>
              </label>

              <button
                type="submit"
                disabled={depositSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
              >
                {depositSubmitting ? 'Submitting...' : 'I have made the transfer'}
              </button>
            </form>
          </div>
        )}

        {tab === 'withdraw' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
            <h3 className="text-lg font-semibold text-white mb-4">New Withdrawal Request</h3>

            {user.kyc_tier < 1 && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 p-3 rounded-lg mb-4 text-sm flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold mb-0.5">Verification required for larger withdrawals</p>
                  <p className="text-yellow-200/80 text-xs">
                    Unverified accounts can withdraw up to ${KYC_THRESHOLD.toLocaleString()} per request.
                  </p>
                </div>
                <Link
                  href="/kyc"
                  className="bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-200 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition"
                >
                  Verify Identity →
                </Link>
              </div>
            )}

            <label className={labelClass}>Method</label>
            <div className="grid grid-cols-2 gap-2 mb-5">
              <button
                type="button"
                onClick={() => setWithdrawMethod('crypto')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition ${
                  withdrawMethod === 'crypto' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                Crypto
              </button>
              <button
                type="button"
                onClick={() => setWithdrawMethod('bank')}
                className={`py-2.5 rounded-lg text-sm font-semibold transition ${
                  withdrawMethod === 'bank' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                Fiat (Bank)
              </button>
            </div>

            <form onSubmit={submitWithdrawal}>
              {withdrawMethod === 'crypto' && (
                <>
                  <label className={labelClass}>Asset</label>
                  <div className="grid grid-cols-3 gap-2 mb-5">
                    {CRYPTO_LIST.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setWithdrawAsset(a)}
                        className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
                          withdrawAsset === a ? 'bg-gray-700 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                      >
                        <AssetIcon symbol={`${a}/USD`} type="crypto" size={20} />
                        <span>{a}</span>
                      </button>
                    ))}
                  </div>

                  <label className={labelClass}>Your {withdrawAsset} Wallet Address</label>
                  <input
                    type="text"
                    value={withdrawAddress}
                    onChange={(e) => setWithdrawAddress(e.target.value)}
                    placeholder={`Enter your ${withdrawAsset} address`}
                    className={`${inputClass} mb-4`}
                  />
                </>
              )}

              {withdrawMethod === 'bank' && (
                <>
                  <label className={labelClass}>Bank Name</label>
                  <input
                    type="text"
                    value={withdrawBankName}
                    onChange={(e) => setWithdrawBankName(e.target.value)}
                    placeholder="e.g. Chase Bank"
                    className={`${inputClass} mb-4`}
                  />

                  <label className={labelClass}>Account Name</label>
                  <input
                    type="text"
                    value={withdrawAccountName}
                    onChange={(e) => setWithdrawAccountName(e.target.value)}
                    placeholder="Full name on account"
                    className={`${inputClass} mb-4`}
                  />

                  <label className={labelClass}>Account Number</label>
                  <input
                    type="text"
                    value={withdrawAccountNumber}
                    onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                    placeholder="Account number"
                    className={`${inputClass} mb-4`}
                  />
                </>
              )}

              <label className={labelClass}>Amount (USD)</label>
              <AmountPills onSelect={setWithdrawAmount} />
              <input
                type="number"
                step="any"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="0.00"
                className={`${inputClass} mb-4`}
              />

              <button
                type="submit"
                disabled={withdrawSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
              >
                {withdrawSubmitting ? 'Submitting...' : 'Submit Withdrawal Request'}
              </button>
            </form>
          </div>
        )}

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-4">Your Requests</h3>

          {historyLoading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : history.length === 0 ? (
            <p className="text-gray-400 text-sm">No requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Type</th>
                    <th className="py-3 pr-4 font-medium">Method</th>
                    <th className="py-3 pr-4 font-medium text-right">Amount</th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((t) => (
                    <tr key={t.id} className="border-b border-gray-800/60 last:border-0 hover:bg-gray-800/30 transition">
                      <td className="py-3 pr-4 text-gray-400 text-xs">{fmtDate(t.created_at)}</td>
                      <td className="py-3 pr-4">
                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                          t.type === 'deposit' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {t.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-gray-300 text-xs">
                        {t.method === 'crypto' ? (
                          <span className="flex items-center gap-2">
                            <AssetIcon symbol={`${t.asset}/USD`} type="crypto" size={16} />
                            <span>{t.asset} (Crypto)</span>
                          </span>
                        ) : (
                          'Bank Transfer'
                        )}
                      </td>
                      <td className="py-3 pr-4 text-white font-semibold font-mono text-right">${Number(t.amount).toFixed(2)}</td>
                      <td className="py-3">{statusBadge(t.status)}</td>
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