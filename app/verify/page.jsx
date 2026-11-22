'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Logo from '@/components/Logo';

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Verification failed');
      return;
    }

    router.push('/login');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-900 border border-gray-800 p-8 rounded-xl w-full max-w-md shadow-2xl shadow-black/30"
    >
      <h1 className="text-2xl font-bold text-white mb-1">Verify your email</h1>
      <p className="text-gray-400 text-sm mb-6">
        We sent a 6-digit code to{' '}
        <span className="text-white font-semibold">{email}</span>
      </p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">
        Verification Code
      </label>
      <input
        type="text"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
        maxLength={6}
        placeholder="000000"
        className="w-full p-4 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-6 text-center text-3xl tracking-[0.5em] font-bold transition font-mono"
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
      >
        {loading ? 'Verifying...' : 'Verify Email'}
      </button>

      <p className="text-gray-500 text-sm mt-6 text-center">
        Wrong email?{' '}
        <Link href="/register" className="text-blue-400 hover:text-blue-300">Start over</Link>
      </p>
    </form>
  );
}

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <div className="px-6 py-5">
        <Link href="/" className="hover:opacity-90 transition inline-block">
          <Logo size="sm" />
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <Suspense fallback={<div className="h-64" />}>
          <VerifyForm />
        </Suspense>
      </div>
    </div>
  );
}