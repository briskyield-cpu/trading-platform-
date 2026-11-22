'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [kyc, setKyc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const meRes = await fetch('/api/me');
      if (!meRes.ok) {
        router.push('/login');
        return;
      }
      const meData = await meRes.json();
      setUser(meData.user);

      const kycRes = await fetch('/api/kyc/status');
      if (kycRes.ok) {
        const kycData = await kycRes.json();
        setKyc(kycData);
      }

      setLoading(false);
    })();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const labelClass = 'block text-gray-500 text-xs uppercase tracking-wide mb-2';

  const tier = kyc?.kyc_tier ?? 0;
  const latest = kyc?.latest_document;

  let kycBadge;
  let kycMessage;
  let kycActionLabel = 'Verify Identity';

  if (tier >= 1) {
    kycBadge = (
      <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">VERIFIED</span>
    );
    kycMessage = 'Your identity is verified. You have full access to all withdrawal limits.';
    kycActionLabel = 'View details';
  } else if (latest?.status === 'pending') {
    kycBadge = (
      <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/10 text-yellow-400">UNDER REVIEW</span>
    );
    kycMessage = 'Your document is being reviewed. We will notify you once complete.';
    kycActionLabel = 'View submission';
  } else if (latest?.status === 'rejected') {
    kycBadge = (
      <span className="text-xs font-bold px-2 py-1 rounded bg-red-500/10 text-red-400">REJECTED</span>
    );
    kycMessage = latest.admin_note || 'Your submission was rejected. Please try again.';
    kycActionLabel = 'Re-submit';
  } else {
    kycBadge = (
      <span className="text-xs font-bold px-2 py-1 rounded bg-gray-700/50 text-gray-400">NOT STARTED</span>
    );
    kycMessage = 'Verify your identity to unlock higher withdrawal limits.';
    kycActionLabel = 'Verify Identity';
  }

  function fmt(n) {
    return '$' + Number(n || 0).toFixed(2);
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={user} />

      <main className="p-6 max-w-3xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-1">Settings</h2>
          <p className="text-gray-400 text-sm">Manage your account details and security.</p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <h3 className="text-lg font-semibold text-white mb-4">Account Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            <div>
              <p className={labelClass}>Full Name</p>
              <p className="text-white text-sm mb-4">{user.full_name}</p>
            </div>
            <div>
              <p className={labelClass}>Email</p>
              <p className="text-white text-sm mb-4">{user.email}</p>
            </div>
            <div>
              <p className={labelClass}>Phone</p>
              <p className="text-white text-sm mb-4">{user.phone || '—'}</p>
            </div>
            <div>
              <p className={labelClass}>Country</p>
              <p className="text-white text-sm mb-4">{user.country || '—'}</p>
            </div>
            <div>
              <p className={labelClass}>Account Type</p>
              <p className="mb-4">
                {user.is_admin === 1 ? (
                  <span className="text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400">ADMIN</span>
                ) : (
                  <span className="text-xs font-bold px-2 py-1 rounded bg-gray-700/50 text-gray-400">TRADER</span>
                )}
              </p>
            </div>
            <div>
              <p className={labelClass}>KYC Status</p>
              <p className="mb-4">{kycBadge}</p>
            </div>
            <div>
              <p className={labelClass}>Cash Balance</p>
              <p className="text-white text-sm mb-4 font-mono">{fmt(user.balance)}</p>
            </div>
            <div>
              <p className={labelClass}>Total Fees Paid</p>
              <p className="text-amber-400 text-sm mb-4 font-mono font-semibold">{fmt(user.total_fees_paid)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6 shadow-lg shadow-black/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Identity Verification</h3>
              <p className="text-gray-400 text-sm">{kycMessage}</p>
            </div>
            <Link
              href="/kyc"
              className="bg-gray-800 hover:bg-gray-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap text-center"
            >
              {kycActionLabel}
            </Link>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-lg shadow-black/20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Password</h3>
              <p className="text-gray-400 text-sm">Change the password used to sign in.</p>
            </div>
            <Link
              href="/settings/password"
              className="bg-gray-800 hover:bg-gray-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap text-center"
            >
              Change Password
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}