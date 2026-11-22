'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';

const COMPLIANCE = {
  entityName: 'Brisk Yield Trading & Investment',
  registrationNumber: '',
  jurisdiction: '',
  licenseNumber: '',
  licenseAuthority: '',
  complianceId: '',
  registeredAddress: '',
  supportEmail: 'support@briskyield.com',
};

const ILLUSTRATIVE_TICKERS = [
  { id: 'aapl', symbol: 'AAPL', base: 228.45, prefix: '$', decimals: 2, pct: '+1.24%', color: 'text-green-400' },
  { id: 'nvda', symbol: 'NVDA', base: 142.18, prefix: '$', decimals: 2, pct: '+2.85%', color: 'text-green-400' },
  { id: 'eurusd', symbol: 'EUR/USD', base: 1.0842, prefix: '', decimals: 4, pct: '+0.31%', color: 'text-green-400' },
  { id: 'gbpusd', symbol: 'GBP/USD', base: 1.2915, prefix: '', decimals: 4, pct: '-0.14%', color: 'text-red-400' },
  { id: 'btcusd', symbol: 'BTC/USD', base: 91420.0, prefix: '$', decimals: 2, pct: '+3.42%', color: 'text-green-400' },
  { id: 'ethusd', symbol: 'ETH/USD', base: 3185.5, prefix: '$', decimals: 2, pct: '+1.90%', color: 'text-green-400' },
];

const LEGAL_DOCS = {
  terms: {
    title: 'Terms of Service',
    updated: 'Effective Date: November 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: 'By accessing or using the Brisk Yield Trading & Investment platform, you agree to be bound by these Terms of Service and all applicable operational rules, security procedures, and compliance policies.',
      },
      {
        heading: '2. Account Eligibility & Tiered Verification',
        body: 'Users must be at least 18 years of age and provide accurate registration details verified via email One-Time Password (OTP). Withdrawals exceeding standard thresholds ($10,000) require completed Tier 1 Know Your Customer (KYC) identity verification.',
      },
      {
        heading: '3. Order Execution & Settlement Review',
        body: 'Market data and execution tools are provided for legitimate multi-asset trading and portfolio management. Brisk Yield reserves the right to review, hold, or reject deposit and withdrawal requests that fail compliance or security screening.',
      },
      {
        heading: '4. Segregated Profit & Cash Accounting',
        body: 'Realized profits moved via the platform\'s Save Profit mechanism are credited directly to the client\'s available cash ledger and recorded in the permanent order audit history.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective Date: November 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect account registration details (full name, email address, phone number, country of residence, and date of birth), transaction and order logs, and identity documents submitted voluntarily for Tier 1 KYC verification.',
      },
      {
        heading: '2. How We Use Your Data',
        body: 'Personal information is processed strictly to authenticate user sessions, execute orders, process fiat and digital asset deposits/withdrawals, fulfill regulatory identity checks, and provide live client desk support.',
      },
      {
        heading: '3. Security & Data Protection',
        body: 'Account credentials are protected using industry-standard cryptographic hashing, sessions are secured via signed tokens, and uploaded KYC documentation is restricted exclusively to authorized compliance officers. We never sell or rent personal data to third parties.',
      },
    ],
  },
  risk: {
    title: 'Risk Disclosure Statement',
    updated: 'Effective Date: November 2026',
    sections: [
      {
        heading: '1. Market & Capital Loss Risk',
        body: 'Trading US equities, foreign exchange (Forex), and digital assets involves substantial risk of financial loss and is not suitable for every investor. Asset prices can fluctuate rapidly due to market liquidity, macroeconomic events, and volatility.',
      },
      {
        heading: '2. No Guarantee of Future Returns',
        body: 'Historical candlestick data, technical chart indicators, and prior portfolio returns do not guarantee future performance. Never commit capital you cannot afford to lose.',
      },
      {
        heading: '3. Non-Advisory Platform Status',
        body: 'Market feeds, live price tickers, and portfolio metrics displayed on Brisk Yield are provided for informational and self-directed execution purposes only and do not constitute personalized investment, legal, or tax advice.',
      },
    ],
  },
  aml: {
    title: 'AML & KYC Compliance Policy',
    updated: 'Effective Date: November 2026',
    sections: [
      {
        heading: '1. Anti-Money Laundering (AML) Commitment',
        body: 'Brisk Yield enforces strict Anti-Money Laundering (AML) and Counter-Terrorist Financing (CTF) controls across all cryptocurrency (BTC, ETH, USDT) and bank wire funding channels.',
      },
      {
        heading: '2. Two-Tier KYC Verification Framework',
        body: 'Tier 0 accounts may explore the platform and execute standard transactions after email OTP verification. Tier 1 verification—requiring a valid government-issued passport, national ID card, or driver\'s license—is strictly mandatory prior to approving any withdrawal exceeding $10,000.',
      },
      {
        heading: '3. Manual Treasury & Settlement Screening',
        body: 'All deposit and withdrawal requests enter a compliance review queue where destination addresses, bank details, and account verification tiers are audited prior to final settlement.',
      },
    ],
  },
};

function CompField({ label, value, pendingLabel = 'Not yet disclosed' }) {
  return (
    <p className="flex justify-between gap-2">
      <span className="text-gray-500">{label}:</span>
      {value ? (
        <span className="text-white text-right">{value}</span>
      ) : (
        <span className="text-yellow-400/80 italic text-right">{pendingLabel}</span>
      )}
    </p>
  );
}

export default function HomePage() {
  const [modalKey, setModalKey] = useState(null);
  const [tickers, setTickers] = useState(() =>
    ILLUSTRATIVE_TICKERS.reduce((acc, t) => ({ ...acc, [t.id]: t.base }), {})
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTickers((prev) => {
        const next = { ...prev };
        ILLUSTRATIVE_TICKERS.forEach((t) => {
          const delta = (Math.random() - 0.48) * (t.base * 0.0012);
          next[t.id] = t.base + delta;
        });
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (modalKey) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalKey]);

  useEffect(() => {
    function onEsc(e) {
      if (e.key === 'Escape') setModalKey(null);
    }
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  function fmtTicker(t) {
    const val = tickers[t.id];
    const num = val.toLocaleString('en-US', {
      minimumFractionDigits: t.decimals,
      maximumFractionDigits: t.decimals,
    });
    return `${t.prefix}${num} (${t.pct})`;
  }

  const doc = modalKey ? LEGAL_DOCS[modalKey] : null;

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-gray-800/80 bg-gray-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Logo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-gray-400">
            <a href="#markets" className="hover:text-white transition-colors">Markets</a>
            <a href="#platform" className="hover:text-white transition-colors">Platform</a>
            <a href="#compliance" className="hover:text-white transition-colors">Licenses &amp; Compliance</a>
            <button
              type="button"
              onClick={() => setModalKey('risk')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Risk Disclosure
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="px-3.5 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/20"
            >
              Open Account
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-gray-800/80">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[44rem] h-[22rem] rounded-full bg-blue-600/10 blur-3xl" />
          <div className="pointer-events-none absolute top-32 right-10 w-[20rem] h-[20rem] rounded-full bg-cyan-500/5 blur-3xl" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 relative">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-gray-900/90 border border-gray-800 text-xs text-gray-300 mb-6 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400"></span>
                </span>
                <span>Multi-Asset Execution &bull; Equities, Forex &amp; Digital Assets</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
                Precision market access built for{' '}
                <span className="text-blue-400">disciplined growth.</span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-gray-400 leading-relaxed max-w-2xl">
                Trade global stocks, major currency pairs, and digital assets from a single unified terminal — backed by real-time candlestick charting, structured profit management, and tiered account security.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-xl shadow-blue-600/20 flex items-center gap-2"
                >
                  <span>Create Live Account</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700/80 text-white font-semibold text-sm transition-all"
                >
                  Access Client Portal
                </Link>
              </div>

              <div className="mt-14 pt-8 border-t border-gray-800/80 grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white">3 Classes</p>
                  <p className="text-xs text-gray-400 mt-1">Equities, Forex &amp; Crypto</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white">2FA / OTP</p>
                  <p className="text-xs text-gray-400 mt-1">Verified Account Onboarding</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white">Tiered KYC</p>
                  <p className="text-xs text-gray-400 mt-1">AML-Screened Settlements</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white">24/7 Desk</p>
                  <p className="text-xs text-gray-400 mt-1">Live In-App Client Support</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Markets */}
        <section id="markets" className="py-16 sm:py-20 border-b border-gray-800/80 bg-gray-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Market Coverage</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">Unified Multi-Asset Liquidity</h2>
              </div>
              <p className="text-sm text-gray-400 max-w-md">
                Monitor live candlestick feeds across 1H, 4H, and 1D intervals with real-time weighted position tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-gray-900/85 border border-gray-800 hover:border-gray-700 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      US Equities
                    </span>
                    <span className="text-xs font-mono text-gray-400">AAPL &bull; TSLA &bull; NVDA</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Global Stock Markets</h3>
                  <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                    Execute fractional or full-share equity positions with live Twelve Data pricing and instant portfolio P&amp;L valuation.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-800/80 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">AAPL</span>
                    <span className="text-green-400">{fmtTicker(ILLUSTRATIVE_TICKERS[0])}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">NVDA</span>
                    <span className="text-green-400">{fmtTicker(ILLUSTRATIVE_TICKERS[1])}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 pt-1 italic">Illustrative data — live prices in platform.</p>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-gray-900/85 border border-gray-800 hover:border-gray-700 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Foreign Exchange
                    </span>
                    <span className="text-xs font-mono text-gray-400">EUR/USD &bull; GBP/USD</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Major &amp; Cross Currency Pairs</h3>
                  <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                    Access global FX pairs with multi-timeframe technical charting and transparent average entry tracking.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-800/80 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">EUR/USD</span>
                    <span className="text-green-400">{fmtTicker(ILLUSTRATIVE_TICKERS[2])}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">GBP/USD</span>
                    <span className="text-red-400">{fmtTicker(ILLUSTRATIVE_TICKERS[3])}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 pt-1 italic">Illustrative data — live prices in platform.</p>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-gray-900/85 border border-gray-800 hover:border-gray-700 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      Digital Assets
                    </span>
                    <span className="text-xs font-mono text-gray-400">BTC &bull; ETH &bull; USDT</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">Spot Crypto &amp; Stablecoin Funding</h3>
                  <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                    Trade top digital assets and fund your wallet via BTC, ETH, USDT, or bank wire with verified settlement tracking.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-800/80 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">BTC/USD</span>
                    <span className="text-green-400">{fmtTicker(ILLUSTRATIVE_TICKERS[4])}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300 font-semibold">ETH/USD</span>
                    <span className="text-green-400">{fmtTicker(ILLUSTRATIVE_TICKERS[5])}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 pt-1 italic">Illustrative data — live prices in platform.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform infrastructure */}
        <section id="platform" className="py-16 sm:py-20 border-b border-gray-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Infrastructure</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">Engineered for Transparency &amp; Control</h2>
              <p className="text-sm text-gray-400 mt-2">
                Every balance movement, open position, and settlement request is logged with institutional accountability.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gray-900 border border-blue-500/30 flex items-center justify-center text-blue-400 font-mono font-bold text-sm shadow-inner">
                  01
                </div>
                <h3 className="text-base font-semibold text-white">Segregated Profit &amp; Cash Ledger</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Track available cash, live unrealized P&amp;L, and banked saved profits separately with a complete audit trail of every order and profit-lock event.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gray-900 border border-blue-500/30 flex items-center justify-center text-blue-400 font-mono font-bold text-sm shadow-inner">
                  02
                </div>
                <h3 className="text-base font-semibold text-white">Multi-Rail Wallet &amp; KYC Controls</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Deposit via QR-verified crypto wallets (BTC, ETH, USDT) or bank wire. High-value withdrawals exceeding <span className="text-gray-200 font-medium">$10,000</span> are protected by mandatory Tier 1 government ID verification.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gray-900 border border-blue-500/30 flex items-center justify-center text-blue-400 font-mono font-bold text-sm shadow-inner">
                  03
                </div>
                <h3 className="text-base font-semibold text-white">Direct Desk Escalation</h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  Get instant automated answers on deposits, withdrawal thresholds, fees, and verification — or escalate directly to a live customer care representative inside your portal.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Compliance */}
        <section id="compliance" className="py-16 sm:py-20 bg-gray-900/40 border-b border-gray-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Governance &amp; Oversight</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">Regulatory Disclosures &amp; Licensing</h2>
              </div>
              <p className="text-sm text-gray-400 max-w-lg">
                Brisk Yield maintains structured compliance standards across client onboarding, custody workflows, and anti-money laundering screening.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-gray-950 border border-gray-800 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Corporate Registration</span>
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                      COMPLIANCE.registrationNumber
                        ? 'bg-green-500/10 text-green-400 border-green-500/20'
                        : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                    }`}>
                      {COMPLIANCE.registrationNumber ? 'Active' : 'Pending Disclose'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white">{COMPLIANCE.entityName}</h3>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Registered Operating Entity &amp; Principal Business Address.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-gray-800/80 text-xs font-mono text-gray-400 space-y-1.5 bg-gray-900/50 p-3 rounded-xl">
                  <CompField label="Entity Reg. No." value={COMPLIANCE.registrationNumber} />
                  <CompField label="Jurisdiction" value={COMPLIANCE.jurisdiction} />
                  <CompField label="Registered Address" value={COMPLIANCE.registeredAddress} />
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-gray-950 border border-gray-800 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Brokerage &amp; Custody</span>
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                      COMPLIANCE.licenseNumber
                        ? 'bg-green-500/10 text-green-400 border-green-500/20'
                        : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                    }`}>
                      {COMPLIANCE.licenseNumber ? 'Active' : 'Pending Disclose'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white">Financial Services Authorization</h3>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Regulatory authorization details for multi-asset order execution and digital asset custody services.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-gray-800/80 text-xs font-mono text-gray-400 space-y-1.5 bg-gray-900/50 p-3 rounded-xl">
                  <CompField label="License No." value={COMPLIANCE.licenseNumber} />
                  <CompField label="Authority" value={COMPLIANCE.licenseAuthority} />
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-gray-950 border border-gray-800 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">AML / KYC Program</span>
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                      Active Controls
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white">Identity &amp; Transaction Screening</h3>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Mandatory email OTP authentication, Tier 1 government ID verification above $10,000, and manual settlement review.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-gray-800/80 flex items-center justify-between text-xs bg-gray-900/50 p-3 rounded-xl">
                  <CompField label="Compliance ID" value={COMPLIANCE.complianceId} pendingLabel="Reserved" />
                  <button
                    type="button"
                    onClick={() => setModalKey('aml')}
                    className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition-colors ml-2 whitespace-nowrap"
                  >
                    Read Policy →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-950 text-gray-400 border-t border-gray-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-gray-800/80">
            <div className="md:col-span-1 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                <p className="font-bold text-white text-base">{COMPLIANCE.entityName}</p>
              </div>
              <p className="text-xs leading-relaxed text-gray-400">
                Multi-asset trading infrastructure with transparent order execution, structured profit management, and verified wallet settlements.
              </p>
              <p className="text-xs text-gray-500 pt-1">
                Compliance &amp; Desk:{' '}
                <a
                  href={`mailto:${COMPLIANCE.supportEmail}`}
                  className="text-gray-300 hover:text-blue-400 transition-colors underline decoration-gray-700"
                >
                  {COMPLIANCE.supportEmail}
                </a>
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Platform</h4>
              <ul className="space-y-2.5 text-xs">
                <li><Link href="/register" className="hover:text-white transition-colors">Create Account</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Client Sign In</Link></li>
                <li><Link href="/trade" className="hover:text-white transition-colors">Trading Terminal</Link></li>
                <li><Link href="/wallet" className="hover:text-white transition-colors">Wallet &amp; Funding</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Legal &amp; Policies</h4>
              <ul className="space-y-2.5 text-xs">
                <li>
                  <button type="button" onClick={() => setModalKey('terms')} className="hover:text-blue-400 transition-colors cursor-pointer text-left">
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setModalKey('privacy')} className="hover:text-blue-400 transition-colors cursor-pointer text-left">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setModalKey('risk')} className="hover:text-blue-400 transition-colors cursor-pointer text-left">
                    Risk Disclosure Statement
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setModalKey('aml')} className="hover:text-blue-400 transition-colors cursor-pointer text-left">
                    AML &amp; KYC Policy
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Regulatory Status</h4>
              <div className="p-3.5 rounded-xl bg-gray-900/90 border border-gray-800 text-[11px] space-y-1.5 text-gray-400 font-mono">
                <p className="text-gray-200 font-sans font-semibold text-xs mb-1">Licensing &amp; Registration</p>
                <p>Registration No.: <span className={COMPLIANCE.registrationNumber ? 'text-white' : 'text-yellow-400/80 italic'}>{COMPLIANCE.registrationNumber || 'Not yet disclosed'}</span></p>
                <p>Regulatory License: <span className={COMPLIANCE.licenseNumber ? 'text-white' : 'text-yellow-400/80 italic'}>{COMPLIANCE.licenseNumber || 'Not yet disclosed'}</span></p>
                <p className="text-gray-500 font-sans pt-1 text-[10px]">
                  Details published upon final regulatory issuance.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-8 space-y-4 text-[11px] leading-relaxed text-gray-500">
            <p>
              <strong className="text-gray-300">Risk Warning:</strong> Trading equities, foreign exchange, and digital assets carries a high level of risk and may not be suitable for all investors. The value of investments can fluctuate significantly, and you may lose part or all of your deposited capital. Ensure you fully understand the risks involved and review our{' '}
              <button
                type="button"
                onClick={() => setModalKey('risk')}
                className="underline text-gray-300 hover:text-blue-400 cursor-pointer"
              >
                Risk Disclosure Statement
              </button>{' '}
              before trading.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-gray-500">
              <p>© 2026 {COMPLIANCE.entityName}. All rights reserved.</p>
              <p className="text-gray-400">256-Bit Encrypted Session &bull; Tiered KYC Protected</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Legal Modal */}
      {doc && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalKey(null)}
        >
          <div
            className="bg-gray-900 border border-gray-700 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  <h3 className="text-lg font-bold text-white">{doc.title}</h3>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{doc.updated}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Close document"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm text-gray-300 leading-relaxed">
              {doc.sections.map((sec) => (
                <div key={sec.heading} className="p-4 rounded-xl bg-gray-950/60 border border-gray-800/80">
                  <h4 className="font-semibold text-white mb-1.5">{sec.heading}</h4>
                  <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-gray-800 flex items-center justify-between bg-gray-950/50 rounded-b-2xl">
              <span className="text-[11px] text-gray-500">Brisk Yield Compliance &amp; Governance</span>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs cursor-pointer transition-colors"
              >
                Acknowledge &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}