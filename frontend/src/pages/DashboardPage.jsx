import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Gauge,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EmptyState,
  ErrorBanner,
  FreshnessBadge,
  KpiSkeleton,
  TableSkeleton,
} from '../components/UiStates';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { askPulseAI, fetchAnomalies, fetchMarketOverview } from '../services/api';
import {
  extractErrorMessage,
  formatCompactUsd,
  formatPercent,
  formatRatioPercent,
  formatTimestamp,
  formatUsd,
} from '../utils/format';

function ChangePill({ value }) {
  if (value === null || value === undefined) return <span className="text-[#A1A1AA]">—</span>;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-financial text-xs font-semibold ${
        positive ? 'text-emerald-400' : 'text-red-400'
      }`}
    >
      {positive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {formatPercent(value)}
    </span>
  );
}

export function DashboardPage() {
  const [aiBrief, setAiBrief] = useState(null);

  const overviewQuery = useQuery({
    queryKey: ['market-overview'],
    queryFn: fetchMarketOverview,
    staleTime: 60_000,
  });

  const anomaliesQuery = useQuery({
    queryKey: ['anomalies-preview'],
    queryFn: () => fetchAnomalies({ onlyFlagged: 'true', contamination: 0.12 }),
    staleTime: 60_000,
  });

  const aiBriefMutation = useMutation({
    mutationFn: () =>
      askPulseAI({
        question:
          'Summarize current crypto market conditions, sentiment, and the top PulseDetect anomaly signals in plain English.',
      }),
    onSuccess: (res) => setAiBrief(res.data),
  });

  const overview = overviewQuery.data?.data?.overview;
  const sentiment = overviewQuery.data?.data?.sentiment;
  const topGainers = overviewQuery.data?.data?.topGainers ?? [];
  const topLosers = overviewQuery.data?.data?.topLosers ?? [];
  const highestVolume = overviewQuery.data?.data?.highestVolume ?? [];
  const meta = overviewQuery.data?.meta;

  const flaggedAnomalies = anomaliesQuery.data?.data?.results?.slice(0, 5) ?? [];

  const volumeChartData = highestVolume.map((a) => ({
    symbol: a.symbol,
    volumeB: Number((a.volume24h / 1e9).toFixed(2)),
    price: a.price,
  }));

  const sentimentHistory = (sentiment?.history ?? []).slice(-14).map((p) => ({
    date: new Date(p.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    value: p.value,
    classification: p.classification,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            Market Intelligence Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Real-time CoinMarketCap market metrics, sentiment, and statistical anomaly signals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {meta && <FreshnessBadge meta={meta} lastUpdated={overview?.lastUpdated} />}
          <button
            type="button"
            onClick={() => {
              overviewQuery.refetch();
              anomaliesQuery.refetch();
            }}
            disabled={overviewQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#18181B] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${overviewQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {overviewQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(overviewQuery.error)}
          onRetry={() => overviewQuery.refetch()}
        />
      )}

      {overviewQuery.isLoading ? (
        <KpiSkeleton count={4} />
      ) : overview ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#2A2418] border-t-2 border-t-[#D4AF37] bg-[#121216] p-5 shadow-md shadow-black/30">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Global Market Cap
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-white">
              {formatCompactUsd(overview.totalMarketCap)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <ChangePill value={overview.marketCapChange24h} />
              <span className="text-xs text-zinc-400">vs yesterday</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#2A2418] border-t-2 border-t-[#F59E0B] bg-[#121216] p-5 shadow-md shadow-black/30">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              24h Trading Volume
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-white">
              {formatCompactUsd(overview.totalVolume24h)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <ChangePill value={overview.volumeChange24h} />
              <span className="text-xs text-zinc-400">vs yesterday</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#2A2418] border-t-2 border-t-[#FBBF24] bg-[#121216] p-5 shadow-md shadow-black/30">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Bitcoin Dominance
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-[#FBBF24]">
              {overview.btcDominance?.toFixed(2)}%
            </p>
            <p className="mt-2 text-xs text-zinc-400">
              ETH Dominance:{' '}
              <span className="font-financial font-semibold text-white">
                {overview.ethDominance != null ? `${overview.ethDominance.toFixed(2)}%` : '—'}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#2A2418] border-t-2 border-t-[#22D3EE] bg-[#121216] p-5 shadow-md shadow-black/30">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Fear &amp; Greed Index
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="font-financial text-2xl font-bold text-white">
                {sentiment ? `${sentiment.value}/100` : '—'}
              </p>
              {sentiment && (
                <span className="rounded-full bg-[#1B1810] border border-[#2A2418] px-2 py-0.5 text-xs font-semibold text-[#FBBF24]">
                  {sentiment.classification}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Active Cryptos:{' '}
              <span className="font-financial font-semibold text-white">
                {overview.activeCryptocurrencies?.toLocaleString() ?? '—'}
              </span>
            </p>
          </div>
        </div>
      ) : null}

      {/* Market Cap Sector Breakdown */}
      {overview && overview.totalMarketCap > 0 && (
        <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-white">
                Market Cap Sector Breakdown
              </h2>
              <p className="text-xs text-slate-400">
                Live CoinMarketCap structural share across Bitcoin, Ethereum, DeFi, and Stablecoins
              </p>
            </div>
            <span className="font-financial text-xs text-[#06B6D4]">
              Derivatives 24h Vol: {formatCompactUsd(overview.derivativesVolume24h)}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Bitcoin Dominance',
                pct: overview.btcDominance ?? 0,
                color: 'bg-[#F59E0B]',
              },
              {
                label: 'Ethereum Dominance',
                pct: overview.ethDominance ?? 0,
                color: 'bg-[#D4AF37]',
              },
              {
                label: 'Stablecoin Share',
                pct: overview.stablecoinMarketCap
                  ? (overview.stablecoinMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-emerald-500',
              },
              {
                label: 'DeFi Sector Share',
                pct: overview.defiMarketCap
                  ? (overview.defiMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-amber-500',
              },
            ].map((sector) => (
              <div key={sector.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{sector.label}</span>
                  <span className="font-financial font-bold text-white">
                    {sector.pct.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${sector.color}`}
                    style={{ width: `${Math.min(100, Math.max(2, sector.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-white">
                Highest 24h Volume Assets
              </h2>
              <p className="text-xs text-[#A1A1AA]">24h spot/reported trading volume ($ Billions)</p>
            </div>
            <Link to="/explorer" className="text-xs font-semibold text-blue-400 hover:underline">
              Explore all →
            </Link>
          </div>
          {volumeChartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="symbol" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} unit="B" />
                  <Tooltip
                    formatter={(val) => [`$${val}B`, '24h Volume']}
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: '#27272A',
                      borderRadius: '8px',
                      color: '#FAFAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="volumeB" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#A1A1AA]">
              Volume chart unavailable.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-white">
                Market Sentiment Trend (14d)
              </h2>
              <p className="text-xs text-[#A1A1AA]">CMC Crypto Fear &amp; Greed Index (0–100)</p>
            </div>
            <Gauge className="h-5 w-5 text-cyan-400" />
          </div>
          {sentimentHistory.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sentimentHistory} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#FBBF24" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#A1A1AA' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                  <Tooltip
                    formatter={(val, _name, props) => [
                      `${val} (${props.payload.classification})`,
                      'Fear & Greed',
                    ]}
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: '#27272A',
                      borderRadius: '8px',
                      color: '#FAFAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#FBBF24"
                    strokeWidth={2.5}
                    fill="url(#sentimentGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#A1A1AA]">
              Historical sentiment series unavailable.
            </div>
          )}
        </div>
      </div>

      {/* Market Cap Sector Breakdown */}
      {overview && overview.totalMarketCap > 0 && (
        <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-white">
                Market Cap Sector Breakdown
              </h2>
              <p className="text-xs text-slate-400">
                Live CoinMarketCap structural share across Bitcoin, Ethereum, DeFi, and Stablecoins
              </p>
            </div>
            <span className="font-financial text-xs text-[#06B6D4]">
              Derivatives 24h Vol: {formatCompactUsd(overview.derivativesVolume24h)}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Bitcoin Dominance',
                pct: overview.btcDominance ?? 0,
                color: 'bg-[#F59E0B]',
              },
              {
                label: 'Ethereum Dominance',
                pct: overview.ethDominance ?? 0,
                color: 'bg-[#D4AF37]',
              },
              {
                label: 'Stablecoin Share',
                pct: overview.stablecoinMarketCap
                  ? (overview.stablecoinMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-emerald-500',
              },
              {
                label: 'DeFi Sector Share',
                pct: overview.defiMarketCap
                  ? (overview.defiMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-amber-500',
              },
            ].map((sector) => (
              <div key={sector.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{sector.label}</span>
                  <span className="font-financial font-bold text-white">
                    {sector.pct.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${sector.color}`}
                    style={{ width: `${Math.min(100, Math.max(2, sector.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <h2 className="font-heading text-base font-bold text-white">Top Gainers (24h)</h2>
          </div>
          <div className="divide-y divide-[#27272A]">
            {topGainers.map((asset) => (
              <Link
                key={asset.id}
                to={`/asset/${asset.symbol}`}
                className="flex items-center justify-between py-2.5 hover:bg-[#16161A] rounded-lg px-2 -mx-2 transition-colors"
              >
                <div>
                  <span className="font-semibold text-sm text-white">{asset.symbol}</span>
                  <span className="ml-2 text-xs text-[#A1A1AA]">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-financial text-sm text-white">
                    {formatUsd(asset.price)}
                  </span>
                  <ChangePill value={asset.percentChange24h} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-red-400" />
            <h2 className="font-heading text-base font-bold text-white">Top Losers (24h)</h2>
          </div>
          <div className="divide-y divide-[#27272A]">
            {topLosers.map((asset) => (
              <Link
                key={asset.id}
                to={`/asset/${asset.symbol}`}
                className="flex items-center justify-between py-2.5 hover:bg-[#16161A] rounded-lg px-2 -mx-2 transition-colors"
              >
                <div>
                  <span className="font-semibold text-sm text-white">{asset.symbol}</span>
                  <span className="ml-2 text-xs text-[#A1A1AA]">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-financial text-sm text-white">
                    {formatUsd(asset.price)}
                  </span>
                  <ChangePill value={asset.percentChange24h} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Market Cap Sector Breakdown */}
      {overview && overview.totalMarketCap > 0 && (
        <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-5">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-white">
                Market Cap Sector Breakdown
              </h2>
              <p className="text-xs text-slate-400">
                Live CoinMarketCap structural share across Bitcoin, Ethereum, DeFi, and Stablecoins
              </p>
            </div>
            <span className="font-financial text-xs text-[#06B6D4]">
              Derivatives 24h Vol: {formatCompactUsd(overview.derivativesVolume24h)}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Bitcoin Dominance',
                pct: overview.btcDominance ?? 0,
                color: 'bg-[#F59E0B]',
              },
              {
                label: 'Ethereum Dominance',
                pct: overview.ethDominance ?? 0,
                color: 'bg-[#D4AF37]',
              },
              {
                label: 'Stablecoin Share',
                pct: overview.stablecoinMarketCap
                  ? (overview.stablecoinMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-emerald-500',
              },
              {
                label: 'DeFi Sector Share',
                pct: overview.defiMarketCap
                  ? (overview.defiMarketCap / overview.totalMarketCap) * 100
                  : 0,
                color: 'bg-amber-500',
              },
            ].map((sector) => (
              <div key={sector.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{sector.label}</span>
                  <span className="font-financial font-bold text-white">
                    {sector.pct.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${sector.color}`}
                    style={{ width: `${Math.min(100, Math.max(2, sector.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-400" />
              <h2 className="font-heading text-base font-bold text-white">
                Recent PulseDetect Signals
              </h2>
            </div>
            <Link to="/anomalies" className="text-xs font-semibold text-blue-400 hover:underline">
              View all →
            </Link>
          </div>
          {anomaliesQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : flaggedAnomalies.length > 0 ? (
            <div className="space-y-3">
              {flaggedAnomalies.map((item) => (
                <Link
                  key={item.symbol}
                  to={`/asset/${item.symbol}`}
                  className="block rounded-lg border border-[#27272A] bg-[#18181B] p-3 hover:border-zinc-500 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">{item.symbol}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.severity === 'high'
                            ? 'bg-red-950 text-red-300'
                            : 'bg-amber-950 text-amber-300'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span className="font-financial text-xs font-semibold text-[#A1A1AA]">
                      Score: {item.anomalyScore.toFixed(3)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#A1A1AA] line-clamp-2">{item.explanation}</p>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No active anomaly signals"
              description={
                anomaliesQuery.data?.data?.warning ||
                'All analyzed assets are within normal cross-sectional ranges.'
              }
            />
          )}
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-cyan-400" />
                <h2 className="font-heading text-base font-bold text-white">
                  PulseAI Market Brief
                </h2>
              </div>
              <Link to="/ai" className="text-xs font-semibold text-blue-400 hover:underline">
                Open PulseAI →
              </Link>
            </div>
            {aiBrief ? (
              <div className="space-y-2">
                <div className="max-h-72 overflow-y-auto rounded-lg bg-[#09090B] p-4 border border-[#27272A]">
                  <MarkdownRenderer content={aiBrief.answer} />
                </div>
                <p className="text-[11px] text-[#A1A1AA]">
                  Grounded at {formatTimestamp(aiBrief.groundedAt)} • Model: {aiBrief.model}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#A1A1AA]">
                Generate an instant, data-grounded market brief combining live CoinMarketCap metrics,
                Fear &amp; Greed sentiment, and PulseDetect ML findings.
              </p>
            )}
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => aiBriefMutation.mutate()}
              disabled={aiBriefMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiBriefMutation.isPending
                ? 'Analyzing live market...'
                : aiBrief
                  ? 'Regenerate Market Brief'
                  : 'Generate Market Brief'}
            </button>
          </div>
        </div>
      </div>

      {highestVolume.length > 0 && (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] overflow-hidden">
          <div className="border-b border-[#27272A] px-5 py-4 flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-white">
              Market Activity Snapshot
            </h2>
            <Link to="/explorer" className="text-xs font-semibold text-blue-400 hover:underline">
              Full Explorer →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs font-semibold uppercase text-[#A1A1AA]">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">24h %</th>
                  <th className="px-5 py-3 text-right">24h Volume</th>
                  <th className="px-5 py-3 text-right">Market Cap</th>
                  <th className="px-5 py-3 text-right">Vol / MCap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {highestVolume.map((a) => (
                  <tr key={a.id} className="hover:bg-[#16161A]">
                    <td className="px-5 py-3">
                      <Link to={`/asset/${a.symbol}`} className="font-semibold text-white hover:text-blue-400">
                        {a.name}{' '}
                        <span className="font-normal text-[#A1A1AA]">({a.symbol})</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-white">
                      {formatUsd(a.price)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <ChangePill value={a.percentChange24h} />
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-zinc-300">
                      {formatCompactUsd(a.volume24h)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-zinc-300">
                      {formatCompactUsd(a.marketCap)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-[#A1A1AA]">
                      {formatRatioPercent(a.volumeToMarketCapRatio)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
