import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import {
  EmptyState,
  ErrorBanner,
  FreshnessBadge,
  TableSkeleton,
} from '../components/UiStates';
import { fetchAnomalies, fetchMarketListings } from '../services/api';
import {
  extractErrorMessage,
  formatCompactUsd,
  formatPercent,
  formatRatioPercent,
  formatUsd,
} from '../utils/format';

const PRESETS = [
  { id: 'unusual-volume', label: 'Unusual Volume (Vol/MCap ≥ 15%)' },
  { id: 'high-activity', label: 'High Market Activity (Vol ≥ $1B)' },
  { id: 'strong-positive', label: 'Strong Positive Move (24h ≥ +5%)' },
  { id: 'strong-negative', label: 'Strong Negative Move (24h ≤ -5%)' },
  { id: 'ml-outliers', label: 'Unusual Market Behavior (PulseDetect)' },
];

export function PulseScanPage() {
  const [activePreset, setActivePreset] = useState('unusual-volume');
  const [minMarketCapM, setMinMarketCapM] = useState(0);
  const [minVolMcapPct, setMinVolMcapPct] = useState(15);
  const [minChange24h, setMinChange24h] = useState('');
  const [maxChange24h, setMaxChange24h] = useState('');
  const [onlyAnomalies, setOnlyAnomalies] = useState(false);

  const listingsQuery = useQuery({
    queryKey: ['pulsescan-listings'],
    queryFn: () => fetchMarketListings({ limit: 100, sortBy: 'volume24h', sortDir: 'desc' }),
    staleTime: 60_000,
  });

  const anomaliesQuery = useQuery({
    queryKey: ['pulsescan-anomalies'],
    queryFn: () => fetchAnomalies({ contamination: 0.12 }),
    staleTime: 60_000,
  });

  const applyPreset = (presetId) => {
    setActivePreset(presetId);
    setMinMarketCapM(0);
    setMinVolMcapPct(0);
    setMinChange24h('');
    setMaxChange24h('');
    setOnlyAnomalies(false);

    if (presetId === 'unusual-volume') setMinVolMcapPct(15);
    else if (presetId === 'high-activity') setMinMarketCapM(1000);
    else if (presetId === 'strong-positive') setMinChange24h('5');
    else if (presetId === 'strong-negative') setMaxChange24h('-5');
    else if (presetId === 'ml-outliers') setOnlyAnomalies(true);
  };

  const anomalyMap = useMemo(() => {
    const map = new Map();
    (anomaliesQuery.data?.data?.results ?? []).forEach((r) => {
      map.set(r.symbol.toUpperCase(), r);
    });
    return map;
  }, [anomaliesQuery.data]);

  const filteredAssets = useMemo(() => {
    const items = listingsQuery.data?.data?.items ?? [];
    return items.filter((a) => {
      if (minMarketCapM > 0 && a.marketCap < minMarketCapM * 1e6) return false;
      if (minVolMcapPct > 0 && a.volumeToMarketCapRatio * 100 < minVolMcapPct) return false;
      if (minChange24h !== '' && (a.percentChange24h ?? -Infinity) < Number(minChange24h)) return false;
      if (maxChange24h !== '' && (a.percentChange24h ?? Infinity) > Number(maxChange24h)) return false;
      if (activePreset === 'high-activity' && a.volume24h < 1e9) return false;
      if (onlyAnomalies) {
        const anom = anomalyMap.get(a.symbol.toUpperCase());
        if (!anom?.isAnomaly) return false;
      }
      return true;
    });
  }, [
    listingsQuery.data,
    minMarketCapM,
    minVolMcapPct,
    minChange24h,
    maxChange24h,
    activePreset,
    onlyAnomalies,
    anomalyMap,
  ]);

  const meta = listingsQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            PulseScan — Smart Market Screener
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Screen top 100 cryptocurrencies using presets or custom liquidity, momentum, and ML anomaly filters.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activePreset === p.id
                ? 'bg-white text-[#09090B]'
                : 'border border-[#27272A] bg-[#111114] text-[#A1A1AA] hover:text-white'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA]">Min Market Cap ($M)</label>
          <input
            type="number"
            min="0"
            value={minMarketCapM}
            onChange={(e) => {
              setActivePreset('custom');
              setMinMarketCapM(Number(e.target.value) || 0);
            }}
            className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 font-financial text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA]">Min Vol/MCap (%)</label>
          <input
            type="number"
            min="0"
            value={minVolMcapPct}
            onChange={(e) => {
              setActivePreset('custom');
              setMinVolMcapPct(Number(e.target.value) || 0);
            }}
            className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 font-financial text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA]">Min 24h %</label>
          <input
            type="number"
            placeholder="Any"
            value={minChange24h}
            onChange={(e) => {
              setActivePreset('custom');
              setMinChange24h(e.target.value);
            }}
            className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 font-financial text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#A1A1AA]">Max 24h %</label>
          <input
            type="number"
            placeholder="Any"
            value={maxChange24h}
            onChange={(e) => {
              setActivePreset('custom');
              setMaxChange24h(e.target.value);
            }}
            className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 font-financial text-sm text-white"
          />
        </div>
        <div className="flex items-end pb-1.5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-white cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAnomalies}
              onChange={(e) => {
                setActivePreset('custom');
                setOnlyAnomalies(e.target.checked);
              }}
              className="rounded border-zinc-600 bg-[#18181B]"
            />
            PulseDetect Flagged Only
          </label>
        </div>
      </div>

      {listingsQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(listingsQuery.error)}
          onRetry={() => listingsQuery.refetch()}
        />
      )}

      {listingsQuery.isLoading ? (
        <TableSkeleton rows={8} />
      ) : filteredAssets.length === 0 ? (
        <EmptyState
          title="No assets match this screen"
          description="Try relaxing your volume-to-market-cap or percentage movement thresholds."
        />
      ) : (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] overflow-hidden">
          <div className="border-b border-[#27272A] bg-[#18181B] px-5 py-2.5 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-blue-400" />
              {filteredAssets.length} matching assets
            </span>
            <span>Informational screener only — not investment advice</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs font-semibold uppercase text-[#A1A1AA]">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">24h %</th>
                  <th className="px-5 py-3 text-right">Market Cap</th>
                  <th className="px-5 py-3 text-right">24h Volume</th>
                  <th className="px-5 py-3 text-right">Vol/MCap</th>
                  <th className="px-5 py-3">PulseDetect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {filteredAssets.map((a) => {
                  const anom = anomalyMap.get(a.symbol.toUpperCase());
                  return (
                    <tr key={a.id} className="hover:bg-[#16161A]">
                      <td className="px-5 py-3">
                        <Link
                          to={`/asset/${a.symbol}`}
                          className="font-semibold text-white hover:text-blue-400"
                        >
                          {a.name}{' '}
                          <span className="font-normal text-[#A1A1AA]">({a.symbol})</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-right font-financial text-white">
                        {formatUsd(a.price)}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-financial font-semibold ${
                          (a.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatPercent(a.percentChange24h)}
                      </td>
                      <td className="px-5 py-3 text-right font-financial text-zinc-300">
                        {formatCompactUsd(a.marketCap)}
                      </td>
                      <td className="px-5 py-3 text-right font-financial text-zinc-300">
                        {formatCompactUsd(a.volume24h)}
                      </td>
                      <td className="px-5 py-3 text-right font-financial font-semibold text-blue-400">
                        {formatRatioPercent(a.volumeToMarketCapRatio)}
                      </td>
                      <td className="px-5 py-3">
                        {anom?.isAnomaly ? (
                          <span className="rounded-full bg-red-950 px-2 py-0.5 text-xs font-semibold text-red-300">
                            {anom.label}
                          </span>
                        ) : (
                          <span className="text-xs text-[#A1A1AA]">Normal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
