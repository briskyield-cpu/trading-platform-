'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Logo from './Logo';
import { useToast } from './Toast';

export default function Navbar({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function checkOrders() {
      try {
        const res = await fetch('/api/orders/check-pending', { method: 'POST' });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data.triggered && data.triggered.length > 0) {
          data.triggered.forEach((t) => {
            toast(`Limit order triggered: ${t.side} ${t.symbol} @ $${t.price}`, 'success');
          });
          router.refresh();
        }
      } catch {
        // silent
      }
    }

    checkOrders();
    return () => {
      cancelled = true;
    };
  }, [pathname, user]);

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/login');
  }

  const links = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/trade', label: 'Trade' },
    { href: '/wallet', label: 'Wallet' },
    { href: '/settings', label: 'Settings' },
  ];

  if (user?.is_admin === 1) {
    links.push({ href: '/admin', label: 'Admin' });
    links.push({ href: '/admin/chat', label: 'Support' });
  }

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-40">
      <div className="px-6 py-3 flex items-center justify-between max-w-7xl mx-auto">
        <Link href="/dashboard" className="hover:opacity-90 transition">
          <Logo size="sm" />
        </Link>

        <div className="flex items-center gap-1">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-4 py-2 rounded-md text-sm transition ${
                  active
                    ? 'bg-gray-800 text-white font-semibold'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-4 pl-4 ml-4 border-l border-gray-800">
          {user && (
            <div className="text-right hidden sm:block">
              <p className="text-xs text-gray-500">Balance</p>
              <p className="text-sm font-semibold text-white font-mono">
                ${Number(user.balance).toFixed(2)}
              </p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="text-sm bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-md transition"
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}