import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowLeft, Bot, ExternalLink, Star } from 'lucide-react';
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
import {
  ErrorBanner,
  FreshnessBadge,
  KpiSkeleton,
} from '../components/UiStates';
import { useWatchlist } from '../context/WatchlistContext';
import { fetchAssetDetail, fetchAssetQuotes } from '../services/api';
import {
  extractErrorMessage,
  formatCompactUsd,
  formatPercent,
  formatRatioPercent,
  formatUsd,
} from '../utils/format';

export function AssetDetailPage() {
  const { symbol } = useParams();
  const { hasSymbol, toggleSymbol } = useWatchlist();

  const detailQuery = useQuery({
    queryKey: ['asset-detail', symbol],
    queryFn: () => fetchAssetDetail(symbol),
    enabled: Boolean(symbol),
  });

  const quotesQuery = useQuery({
    queryKey: ['asset-quotes', symbol],
    queryFn: () => fetchAssetQuotes(symbol),
    enabled: Boolean(symbol),
  });

  const asset = detailQuery.data?.data?.asset;
  const anomaly = detailQuery.data?.data?.anomaly;
  const meta = detailQuery.data?.meta;
  const horizons = quotesQuery.data?.data?.horizons ?? [];

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <KpiSkeleton count={4} />
      </div>
    );
  }

  if (detailQuery.isError || !asset) {
    return (
      <div className="space-y-4">
        <Link
          to="/explorer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Markets
        </Link>
        <ErrorBanner
          message={extractErrorMessage(detailQuery.error)}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const saved = hasSymbol(asset.symbol);
  const websiteUrl = asset.info?.urls?.website?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/explorer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Markets
          </Link>
          <div className="mt-2 flex items-center gap-3">
            {asset.info?.logo && (
              <img
                src={asset.info.logo}
                alt={asset.name}
                className="h-9 w-9 rounded-full border border-[#27272A]"
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-2xl font-extrabold text-white">
                  {asset.name}
                </h1>
                <span className="rounded-md bg-[#18181B] px-2 py-0.5 font-financial text-xs font-semibold text-[#A1A1AA]">
                  {asset.symbol}
                </span>
                {asset.rank && (
                  <span className="rounded-md bg-blue-950/60 px-2 py-0.5 font-financial text-xs font-semibold text-blue-300">
                    Rank #{asset.rank}
                  </span>
                )}
              </div>
              {meta && (
                <div className="mt-1">
                  <FreshnessBadge meta={meta} lastUpdated={asset.lastUpdated} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSymbol(asset.symbol)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
              saved
                ? 'border-amber-700 bg-amber-950/50 text-amber-300'
                : 'border-[#27272A] bg-[#111114] text-white hover:bg-[#18181B]'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${saved ? 'fill-amber-400 text-amber-400' : ''}`} />
            {saved ? 'Saved in Watchlist' : 'Add to Watchlist'}
          </button>
          <Link
            to={`/ai?symbol=${encodeURIComponent(asset.symbol)}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask PulseAI
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Current Price</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">
            {formatUsd(asset.price)}
          </p>
          <p
            className={`mt-2 font-financial text-xs font-semibold ${
              (asset.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatPercent(asset.percentChange24h)} (24h)
          </p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Market Cap</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">
            {formatCompactUsd(asset.marketCap)}
          </p>
          <p className="mt-2 text-xs text-[#A1A1AA]">
            Dominance:{' '}
            <span className="font-financial font-semibold text-white">
              {asset.marketCapDominance != null ? `${asset.marketCapDominance.toFixed(2)}%` : '—'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">24h Trading Volume</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">
            {formatCompactUsd(asset.volume24h)}
          </p>
          <p className="mt-2 text-xs text-[#A1A1AA]">
            24h Vol Change:{' '}
            <span className="font-financial font-semibold text-white">
              {formatPercent(asset.volumeChange24h)}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Vol / Market Cap Proxy</p>
          <p className="mt-2 font-financial text-2xl font-bold text-white">
            {formatRatioPercent(asset.volumeToMarketCapRatio)}
          </p>
          <p className="mt-2 text-xs text-[#A1A1AA]">Turnover proxy (not order-book depth)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <h2 className="font-heading text-base font-bold text-white">
            Multi-Horizon Price Change (%)
          </h2>
          <p className="mb-4 text-xs text-[#A1A1AA]">
            Percentage change across CMC-reported lookback horizons
          </p>
          {horizons.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={horizons} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="horizon" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} unit="%" />
                  <ReferenceLine y={0} stroke="#52525B" />
                  <Tooltip
                    formatter={(val) => [`${Number(val).toFixed(2)}%`, 'Change']}
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: '#27272A',
                      borderRadius: '8px',
                      color: '#FAFAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="changePercent" radius={[4, 4, 0, 0]}>
                    {horizons.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.changePercent >= 0 ? '#22C55E' : '#EF4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[#A1A1AA]">Multi-horizon quote data unavailable.</p>
          )}
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-400" />
              <h2 className="font-heading text-base font-bold text-white">
                PulseDetect Anomaly Assessment
              </h2>
            </div>
            {anomaly && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  anomaly.isAnomaly
                    ? anomaly.severity === 'high'
                      ? 'bg-red-950 text-red-300'
                      : 'bg-amber-950 text-amber-300'
                    : 'bg-emerald-950 text-emerald-300'
                }`}
              >
                {anomaly.label}
              </span>
            )}
          </div>

          {anomaly ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-[#18181B] p-3 border border-[#27272A]">
                <span className="text-xs font-medium text-[#A1A1AA]">Isolation Forest Score</span>
                <span className="font-financial text-base font-bold text-white">
                  {anomaly.anomalyScore.toFixed(4)}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-200">{anomaly.explanation}</p>
              {anomaly.unusualFeatures.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-[#A1A1AA] mb-2">
                    Statistical Deviations (vs Top-100 Peer Mean)
                  </p>
                  <div className="space-y-2">
                    {anomaly.unusualFeatures.map((uf) => (
                      <div
                        key={uf.feature}
                        className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-white">{uf.label}</span>
                        <span className="font-financial font-semibold text-blue-400">
                          {uf.zScore != null ? `${uf.zScore > 0 ? '+' : ''}${uf.zScore}σ` : uf.direction}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#A1A1AA]">
              PulseDetect ML service is currently unavailable for this asset.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
        <h2 className="font-heading text-base font-bold text-white">Supply &amp; Project Info</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-[#A1A1AA]">Circulating Supply</p>
            <p className="mt-1 font-financial text-sm font-semibold text-white">
              {asset.circulatingSupply?.toLocaleString() ?? '—'} {asset.symbol}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Total Supply</p>
            <p className="mt-1 font-financial text-sm font-semibold text-white">
              {asset.totalSupply?.toLocaleString() ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A1A1AA]">Max Supply</p>
            <p className="mt-1 font-financial text-sm font-semibold text-white">
              {asset.maxSupply ? asset.maxSupply.toLocaleString() : 'Uncapped / N/A'}
            </p>
          </div>
        </div>
        {asset.info?.description && (
          <p className="mt-4 border-t border-[#27272A] pt-4 text-sm leading-relaxed text-[#A1A1AA]">
            {asset.info.description}
          </p>
        )}
        {websiteUrl && (
          <a
            href={websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
          >
            Official Website <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
