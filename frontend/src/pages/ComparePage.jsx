import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorBanner, FreshnessBadge, KpiSkeleton } from '../components/UiStates';
import { fetchAnomalies, fetchMarketListings } from '../services/api';
import {
  extractErrorMessage,
  formatCompactUsd,
  formatPercent,
  formatRatioPercent,
  formatUsd,
} from '../utils/format';

const COLORS = ['#D4AF37', '#F59E0B', '#22C55E'];

export function ComparePage() {
  const [selectedSymbols, setSelectedSymbols] = useState(['BTC', 'ETH', 'SOL']);

  const listingsQuery = useQuery({
    queryKey: ['compare-listings'],
    queryFn: () => fetchMarketListings({ limit: 100, sortBy: 'rank', sortDir: 'asc' }),
    staleTime: 60_000,
  });

  const anomaliesQuery = useQuery({
    queryKey: ['compare-anomalies'],
    queryFn: () => fetchAnomalies({ contamination: 0.12 }),
    staleTime: 60_000,
  });

  const allAssets = listingsQuery.data?.data?.items ?? [];
  const meta = listingsQuery.data?.meta;

  const assetMap = useMemo(
    () => new Map(allAssets.map((a) => [a.symbol.toUpperCase(), a])),
    [allAssets]
  );

  const anomalyMap = useMemo(
    () =>
      new Map(
        (anomaliesQuery.data?.data?.results ?? []).map((r) => [r.symbol.toUpperCase(), r])
      ),
    [anomaliesQuery.data]
  );

  const comparedAssets = selectedSymbols
    .map((sym) => assetMap.get(sym.toUpperCase()))
    .filter(Boolean);

  const horizonChartData = useMemo(() => {
    const horizons = [
      { label: '1h', key: 'percentChange1h' },
      { label: '24h', key: 'percentChange24h' },
      { label: '7d', key: 'percentChange7d' },
      { label: '30d', key: 'percentChange30d' },
    ];
    return horizons.map((h) => {
      const row = { horizon: h.label };
      comparedAssets.forEach((a) => {
        row[a.symbol] = Number((a[h.key] ?? 0).toFixed(2));
      });
      return row;
    });
  }, [comparedAssets]);

  const handleSymbolChange = (slotIdx, newSym) => {
    setSelectedSymbols((prev) => {
      const next = [...prev];
      next[slotIdx] = newSym;
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white flex items-center gap-2">
            <GitCompare className="h-6 w-6 text-[#FBBF24]" />
            Asset Compare Matrix
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compare up to 3 cryptocurrencies side-by-side across liquidity, multi-horizon momentum, and PulseDetect ML scores.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Selector Row */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx}>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Asset Slot {idx + 1}
            </label>
            <select
              value={selectedSymbols[idx]}
              onChange={(e) => handleSymbolChange(idx, e.target.value)}
              className="w-full rounded-lg border border-[#1E293B] bg-[#131C31] px-3 py-2 text-sm font-medium text-white"
            >
              {allAssets.map((a) => (
                <option key={a.symbol} value={a.symbol}>
                  #{a.rank} {a.name} ({a.symbol})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {listingsQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(listingsQuery.error)}
          onRetry={() => listingsQuery.refetch()}
        />
      )}

      {listingsQuery.isLoading ? (
        <KpiSkeleton count={3} />
      ) : (
        <>
          {/* Comparison Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {comparedAssets.map((a, idx) => {
              const anom = anomalyMap.get(a.symbol.toUpperCase());
              return (
                <div
                  key={a.symbol}
                  className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5 space-y-3"
                  style={{ borderTopWidth: '3px', borderTopColor: COLORS[idx] }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-heading text-lg font-bold text-white">
                        {a.name} ({a.symbol})
                      </h2>
                      <p className="text-xs text-slate-400">CMC Rank #{a.rank}</p>
                    </div>
                    <span className="font-financial text-lg font-bold text-white">
                      {formatUsd(a.price)}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-[#1E293B] pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Market Cap</span>
                      <span className="font-financial text-white">
                        {formatCompactUsd(a.marketCap)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">24h Volume</span>
                      <span className="font-financial text-white">
                        {formatCompactUsd(a.volume24h)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Vol / MCap Proxy</span>
                      <span className="font-financial text-[#06B6D4]">
                        {formatRatioPercent(a.volumeToMarketCapRatio)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">24h / 7d Change</span>
                      <span className="font-financial text-white">
                        {formatPercent(a.percentChange24h)} / {formatPercent(a.percentChange7d)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">PulseDetect ML</span>
                      <span
                        className={`font-semibold ${
                          anom?.isAnomaly ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {anom ? `${anom.label} (${anom.anomalyScore.toFixed(2)})` : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Multi-Horizon Comparison Chart */}
          <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5">
            <h2 className="font-heading text-base font-bold text-white">
              Multi-Horizon Return Comparison (%)
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Comparing 1h, 24h, 7d, and 30d percentage changes side-by-side
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={horizonChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="horizon" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} unit="%" />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Change']}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  {comparedAssets.map((a, idx) => (
                    <Bar
                      key={a.symbol}
                      dataKey={a.symbol}
                      fill={COLORS[idx]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
