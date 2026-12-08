import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Scale } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTrading } from '../context/TradingContext';

const TRADERS = {
  Chaser: {
    name: 'The Chaser',
    tagline: 'Enters late breakouts, moves stop-losses, overleverages on green candles.',
    trades: 48,
    winRate: 35.4,
    profitFactor: 0.74,
    netReturnPct: -18.6,
    percentile: 21,
    verdict: 'No Statistical Edge (Bottom 21% vs 2,000 Random Traders)',
    verdictTone: 'bearish',
    bins: [
      { range: '-30%', count: 140 },
      { range: '-20%', count: 380, highlight: true },
      { range: '-10%', count: 520 },
      { range: '0%', count: 480 },
      { range: '+10%', count: 310 },
      { range: '+20%', count: 170 },
    ],
  },
  Steady: {
    name: 'The Steady',
    tagline: 'Waits for pullbacks, caps risk at 1.5% per trade, follows written exit rules.',
    trades: 48,
    winRate: 56.2,
    profitFactor: 1.84,
    netReturnPct: 24.3,
    percentile: 91,
    verdict: 'Positive Edge (Top 9% vs 2,000 Random Traders)',
    verdictTone: 'bullish',
    bins: [
      { range: '-30%', count: 140 },
      { range: '-20%', count: 380 },
      { range: '-10%', count: 520 },
      { range: '0%', count: 480 },
      { range: '+10%', count: 310 },
      { range: '+20%', count: 170, highlight: true },
    ],
  },
};

export function EdgeCheckPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = searchParams.get('trader') === 'Steady' ? 'Steady' : 'Chaser';
  const [selected, setSelected] = useState(initial);
  const { markTourStep } = useTrading();

  useEffect(() => {
    markTourStep(selected === 'Steady' ? 2 : 1);
  }, [selected, markTourStep]);

  const trader = TRADERS[selected];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">Edge Check</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            48 demo trades tested against 2,000 randomized entry/exit simulations on CMC price distributions.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#27272A] bg-[#111114] p-1">
          {['Chaser', 'Steady'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelected(key);
                setSearchParams({ trader: key });
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selected === key ? 'bg-white text-[#09090B]' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {TRADERS[key].name}
            </button>
          ))}
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={`rounded-xl border p-5 ${
          trader.verdictTone === 'bullish'
            ? 'border-emerald-800/70 bg-emerald-950/30'
            : 'border-red-900/70 bg-red-950/30'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Scale
            className={`h-5 w-5 ${
              trader.verdictTone === 'bullish' ? 'text-emerald-400' : 'text-red-400'
            }`}
          />
          <p className="font-heading text-base font-bold text-white">{trader.verdict}</p>
        </div>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">{trader.tagline}</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Sample Size</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">{trader.trades} trades</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Win Rate</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">{trader.winRate}%</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Profit Factor</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">{trader.profitFactor}</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Net Return</p>
          <p
            className={`mt-2 font-financial text-2xl font-bold ${
              trader.netReturnPct >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {trader.netReturnPct >= 0 ? '+' : ''}
            {trader.netReturnPct}%
          </p>
        </div>
      </div>

      {/* Distribution Chart */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
        <h2 className="font-heading text-base font-bold text-white">
          Simulated Random Trader Distribution (2,000 runs)
        </h2>
        <p className="mb-4 text-xs text-[#A1A1AA]">
          Highlighted bar marks where {trader.name} lands ({trader.percentile}th percentile).
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trader.bins} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
              <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
              <ReferenceLine x="0%" stroke="#52525B" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111114',
                  borderColor: '#27272A',
                  borderRadius: '8px',
                  color: '#FAFAFA',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {trader.bins.map((b, idx) => (
                  <Cell
                    key={idx}
                    fill={
                      b.highlight
                        ? trader.verdictTone === 'bullish'
                          ? '#22C55E'
                          : '#EF4444'
                        : '#27272A'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
