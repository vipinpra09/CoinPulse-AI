import { useEffect, useMemo, useState } from 'react';
import { useTrading } from '../context/TradingContext';
import { formatPercent, formatTimestamp, formatUsd } from '../utils/format';

export function JournalPage() {
  const { journal, markTourStep } = useTrading();
  const [traderFilter, setTraderFilter] = useState('All');
  const [coinFilter, setCoinFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('All');

  useEffect(() => {
    markTourStep(3);
  }, [markTourStep]);

  const filtered = useMemo(() => {
    return journal.filter((t) => {
      if (traderFilter !== 'All' && t.trader !== traderFilter) return false;
      if (coinFilter && !t.symbol.toLowerCase().includes(coinFilter.toLowerCase())) return false;
      if (resultFilter === 'Winners' && t.pnlUsd < 0) return false;
      if (resultFilter === 'Losers' && t.pnlUsd >= 0) return false;
      return true;
    });
  }, [journal, traderFilter, coinFilter, resultFilter]);

  const netPnl = filtered.reduce((acc, t) => acc + t.pnlUsd, 0);
  const winCount = filtered.filter((t) => t.pnlUsd >= 0).length;
  const winRate = filtered.length > 0 ? (winCount / filtered.length) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-white">Trading Journal</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Every closed practice trade and demo trader record, with entry, exit, strategy, and discipline tags.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <p className="text-xs uppercase text-[#A1A1AA]">Filtered Trades</p>
          <p className="mt-1 font-financial text-2xl font-bold text-white">{filtered.length}</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <p className="text-xs uppercase text-[#A1A1AA]">Win Rate</p>
          <p className="mt-1 font-financial text-2xl font-bold text-white">{winRate.toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <p className="text-xs uppercase text-[#A1A1AA]">Net PnL</p>
          <p
            className={`mt-1 font-financial text-2xl font-bold ${
              netPnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {netPnl >= 0 ? '+' : ''}
            {formatUsd(netPnl)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 sm:grid-cols-3">
        <select
          value={traderFilter}
          onChange={(e) => setTraderFilter(e.target.value)}
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
        >
          <option value="All">All Traders</option>
          <option value="You">You</option>
          <option value="Steady">The Steady</option>
          <option value="Chaser">The Chaser</option>
        </select>

        <input
          type="text"
          value={coinFilter}
          onChange={(e) => setCoinFilter(e.target.value)}
          placeholder="Filter by coin (e.g. BTC)..."
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
        />

        <select
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
        >
          <option value="All">All Results</option>
          <option value="Winners">Winners Only</option>
          <option value="Losers">Losers Only</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111114]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#27272A] bg-[#18181B] text-xs uppercase text-[#A1A1AA]">
            <tr>
              <th className="px-4 py-3">Trader</th>
              <th className="px-4 py-3">Coin</th>
              <th className="px-4 py-3">Side</th>
              <th className="px-4 py-3 text-right">Entry</th>
              <th className="px-4 py-3 text-right">Exit</th>
              <th className="px-4 py-3 text-right">PnL</th>
              <th className="px-4 py-3">Strategy</th>
              <th className="px-4 py-3">Discipline</th>
              <th className="px-4 py-3">Closed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#27272A]">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-[#16161A]">
                <td className="px-4 py-3 font-medium text-white">{t.trader}</td>
                <td className="px-4 py-3 font-semibold text-white">{t.symbol}</td>
                <td className="px-4 py-3 text-xs text-[#A1A1AA]">{t.side}</td>
                <td className="px-4 py-3 text-right font-financial">{formatUsd(t.entryPrice)}</td>
                <td className="px-4 py-3 text-right font-financial">{formatUsd(t.exitPrice)}</td>
                <td
                  className={`px-4 py-3 text-right font-financial font-semibold ${
                    t.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {t.pnlUsd >= 0 ? '+' : ''}
                  {formatUsd(t.pnlUsd)} ({formatPercent(t.pnlPct)})
                </td>
                <td className="px-4 py-3 text-xs text-[#A1A1AA]">{t.strategy}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      t.discipline === 'Followed Plan'
                        ? 'bg-emerald-950 text-emerald-300'
                        : 'bg-amber-950 text-amber-300'
                    }`}
                  >
                    {t.discipline}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-[#A1A1AA]">
                  {formatTimestamp(t.closedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
