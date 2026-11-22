'use client';

import {
  TokenBTC,
  TokenETH,
  TokenSOL,
  TokenUSDT,
  TokenXRP,
  TokenADA,
  TokenDOGE,
  TokenMATIC,
  TokenDOT,
  TokenLINK,
} from '@web3icons/react';
import {
  FlagUnitedStates,
  FlagUnitedKingdom,
} from '@ds-mo/icons';
import AppleIcon from '@thesvg/react/apple';
import MicrosoftIcon from '@thesvg/react/microsoft';
import TeslaIcon from '@thesvg/react/tesla-badge';
import GoogleIcon from '@thesvg/react/google';
import AmazonIcon from '@thesvg/react/amazon';
import NVIDIAIcon from '@thesvg/react/nvidia';
import MetaIcon from '@thesvg/react/meta';
import NetflixIcon from '@thesvg/react/netflix';
import AMDIcon from '@thesvg/react/amd';
import IntelIcon from '@thesvg/react/intel';
import ChaseIcon from '@thesvg/react/chase';
import VisaIcon from '@thesvg/react/visa';

const CRYPTO_ICONS = {
  BTC: TokenBTC,
  ETH: TokenETH,
  SOL: TokenSOL,
  USDT: TokenUSDT,
  XRP: TokenXRP,
  ADA: TokenADA,
  DOGE: TokenDOGE,
  MATIC: TokenMATIC,
  DOT: TokenDOT,
  LINK: TokenLINK,
};

const STOCK_ICONS = {
  AAPL: AppleIcon,
  MSFT: MicrosoftIcon,
  TSLA: TeslaIcon,
  GOOGL: GoogleIcon,
  AMZN: AmazonIcon,
  NVDA: NVIDIAIcon,
  META: MetaIcon,
  NFLX: NetflixIcon,
  AMD: AMDIcon,
  INTC: IntelIcon,
  JPM: ChaseIcon,
  V: VisaIcon,
};

const FOREX_FLAGS = {
  USD: FlagUnitedStates,
  GBP: FlagUnitedKingdom,
};

const FOREX_COLORS = {
  EUR: 'bg-blue-700',
  JPY: 'bg-red-700',
  AUD: 'bg-yellow-700',
  CAD: 'bg-red-800',
  CHF: 'bg-red-900',
  NZD: 'bg-gray-600',
};

function CryptoIcon({ symbol, size }) {
  const base = symbol.split('/')[0];
  const Icon = CRYPTO_ICONS[base];
  if (!Icon) return null;
  return <Icon size={size} variant="branded" />;
}

function StockIcon({ symbol, size }) {
  const Icon = STOCK_ICONS[symbol];
  if (!Icon) return null;
  return <Icon width={size} height={size} />;
}

function ForexIcon({ symbol, size }) {
  const [base, quote] = symbol.split('/');
  const BaseFlag = FOREX_FLAGS[base];
  const QuoteFlag = FOREX_FLAGS[quote];

  const FlagBox = ({ Flag, code }) => {
    if (Flag) {
      return (
        <div className="rounded-sm overflow-hidden" style={{ width: size * 0.48, height: size * 0.7 }}>
          <Flag size={size * 0.7} />
        </div>
      );
    }
    return (
      <div
        className={`flex items-center justify-center rounded-sm ${FOREX_COLORS[code] || 'bg-gray-700'} text-white font-bold`}
        style={{ width: size * 0.48, height: size * 0.7, fontSize: size * 0.3 }}
      >
        {code}
      </div>
    );
  };

  return (
    <div className="flex items-center justify-center gap-0.5" style={{ width: size, height: size }}>
      <FlagBox Flag={BaseFlag} code={base} />
      <FlagBox Flag={QuoteFlag} code={quote} />
    </div>
  );
}

export default function AssetIcon({ symbol, type, size = 24 }) {
  if (!symbol || !type) return null;

  if (type === 'crypto') return <CryptoIcon symbol={symbol} size={size} />;
  if (type === 'stock') return <StockIcon symbol={symbol} size={size} />;
  if (type === 'forex') return <ForexIcon symbol={symbol} size={size} />;

  return null;
}