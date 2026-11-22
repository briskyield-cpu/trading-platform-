'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Logo from '@/components/Logo';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Could not send reset code');
      return;
    }

    router.push('/reset-password?email=' + encodeURIComponent(email));
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <div className="px-6 py-5">
        <Link href="/" className="hover:opacity-90 transition inline-block">
          <Logo size="sm" />
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <form
          onSubmit={handleSubmit}
          className="bg-gray-900 border border-gray-800 p-8 rounded-xl w-full max-w-md"
        >
          <h1 className="text-2xl font-bold text-white mb-1">Forgot your password?</h1>
          <p className="text-gray-400 text-sm mb-6">
            Enter your email and we&apos;ll send you a 6-digit code to reset it.
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-6 transition"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send reset code'}
          </button>

          <p className="text-gray-500 text-sm mt-6 text-center">
            Remembered it?{' '}
            <Link href="/login" className="text-blue-400 hover:text-blue-300">Back to login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}