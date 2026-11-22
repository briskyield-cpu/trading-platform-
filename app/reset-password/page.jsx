'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Logo from '@/components/Logo';

function PasswordInput({ label, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div className="mb-4">
      <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required
          minLength={6}
          className="w-full p-3 pr-12 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none transition"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    const res = await fetch('/api/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, newPassword }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Could not reset password');
      return;
    }

    router.push('/login?reset=success');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-900 border border-gray-800 p-8 rounded-xl w-full max-w-md"
    >
      <h1 className="text-2xl font-bold text-white mb-1">Reset your password</h1>
      <p className="text-gray-400 text-sm mb-6">
        We sent a 6-digit code to <span className="text-white font-semibold">{email}</span>
      </p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Verification Code</label>
      <input
        type="text"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
        maxLength={6}
        placeholder="000000"
        className="w-full p-4 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-5 text-center text-2xl tracking-[0.4em] font-bold transition"
      />

      <PasswordInput
        label="New Password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
      />
      <PasswordInput
        label="Confirm New Password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50 mt-2"
      >
        {loading ? 'Resetting...' : 'Reset Password'}
      </button>

      <p className="text-gray-500 text-sm mt-6 text-center">
        Didn&apos;t get the code?{' '}
        <Link href="/forgot-password" className="text-blue-400 hover:text-blue-300">Try again</Link>
      </p>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <div className="px-6 py-5">
        <Link href="/" className="hover:opacity-90 transition inline-block">
          <Logo size="sm" />
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <Suspense fallback={<div className="h-64" />}>
          <ResetForm />
        </Suspense>
      </div>
    </div>
  );
}