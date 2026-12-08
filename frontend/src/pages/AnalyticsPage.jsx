import { useEffect, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTrading } from '../context/TradingContext';
import { formatUsd } from '../utils/format';

export function AnalyticsPage() {
  const { journal, markTourStep } = useTrading();

  useEffect(() => {
    markTourStep(4);
  }, [markTourStep]);

  const byDiscipline = useMemo(() => {
    const map = new Map();
    journal.forEach((t) => {
      const key = t.discipline || 'Other';
      map.set(key, (map.get(key) ?? 0) + t.pnlUsd);
    });
    return Array.from(map.entries()).map(([name, pnl]) => ({
      name,
      pnl: Number(pnl.toFixed(2)),
    }));
  }, [journal]);

  const byStrategy = useMemo(() => {
    const map = new Map();
    journal.forEach((t) => {
      const key = t.strategy || 'Manual';
      const cur = map.get(key) || { strategy: key, trades: 0, pnl: 0 };
      cur.trades += 1;
      cur.pnl += t.pnlUsd;
      map.set(key, cur);
    });
    return Array.from(map.values());
  }, [journal]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-white">
          Trade Analytics
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Splits your trading journal by discipline, strategy, and coin to show what wins and what loses.
        </p>
      </div>

      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
        <h2 className="font-heading text-base font-bold text-white">PnL by Discipline</h2>
        <p className="mb-4 text-xs text-[#A1A1AA]">
          Following your written plan vs breaking rules or overleveraging
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDiscipline} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
              <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} unit="$" />
              <Tooltip
                formatter={(v) => [formatUsd(v), 'Net PnL']}
                contentStyle={{
                  backgroundColor: '#111114',
                  borderColor: '#27272A',
                  borderRadius: '8px',
                  color: '#FAFAFA',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                {byDiscipline.map((entry, idx) => (
                  <Cell key={idx} fill={entry.pnl >= 0 ? '#22C55E' : '#EF4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111114]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#27272A] bg-[#18181B] text-xs uppercase text-[#A1A1AA]">
            <tr>
              <th className="px-4 py-3">Strategy</th>
              <th className="px-4 py-3 text-right">Trades</th>
              <th className="px-4 py-3 text-right">Net PnL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#27272A]">
            {byStrategy.map((row) => (
              <tr key={row.strategy} className="hover:bg-[#16161A]">
                <td className="px-4 py-3 font-medium text-white">{row.strategy}</td>
                <td className="px-4 py-3 text-right font-financial">{row.trades}</td>
                <td
                  className={`px-4 py-3 text-right font-financial font-semibold ${
                    row.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {row.pnl >= 0 ? '+' : ''}
                  {formatUsd(row.pnl)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
