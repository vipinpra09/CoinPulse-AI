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
  if (value === null || value === undefined) return <span className="text-[#64748B]">—</span>;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-financial text-xs font-semibold ${
        positive ? 'text-[#16A34A]' : 'text-[#DC2626]'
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
    onSuccess: (res) => {
      setAiBrief(res.data);
    },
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            Market Intelligence Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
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

      {/* KPI Cards */}
      {overviewQuery.isLoading ? (
        <KpiSkeleton count={4} />
      ) : overview ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Global Market Cap
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-[#0F172A]">
              {formatCompactUsd(overview.totalMarketCap)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <ChangePill value={overview.marketCapChange24h} />
              <span className="text-xs text-[#64748B]">vs yesterday</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              24h Trading Volume
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-[#0F172A]">
              {formatCompactUsd(overview.totalVolume24h)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <ChangePill value={overview.volumeChange24h} />
              <span className="text-xs text-[#64748B]">vs yesterday</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Bitcoin Dominance
            </p>
            <p className="mt-2 font-financial text-2xl font-bold text-[#0F172A]">
              {overview.btcDominance?.toFixed(2)}%
            </p>
            <p className="mt-2 text-xs text-[#64748B]">
              ETH Dominance:{' '}
              <span className="font-financial font-semibold text-[#0F172A]">
                {overview.ethDominance != null ? `${overview.ethDominance.toFixed(2)}%` : '—'}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Fear &amp; Greed Index
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="font-financial text-2xl font-bold text-[#0F172A]">
                {sentiment ? `${sentiment.value}/100` : '—'}
              </p>
              {sentiment && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#0F172A]">
                  {sentiment.classification}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-[#64748B]">
              Active Cryptos:{' '}
              <span className="font-financial font-semibold text-[#0F172A]">
                {overview.activeCryptocurrencies?.toLocaleString() ?? '—'}
              </span>
            </p>
          </div>
        </div>
      ) : null}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Highest Volume Assets Chart */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Highest 24h Volume Assets
              </h2>
              <p className="text-xs text-[#64748B]">24h spot/reported trading volume ($ Billions)</p>
            </div>
            <Link
              to="/explorer"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Explore all →
            </Link>
          </div>
          {volumeChartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="symbol" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} unit="B" />
                  <Tooltip
                    formatter={(val) => [`$${val}B`, '24h Volume']}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="volumeB" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
              Volume chart unavailable.
            </div>
          )}
        </div>

        {/* Fear & Greed Trend */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Market Sentiment Trend (14d)
              </h2>
              <p className="text-xs text-[#64748B]">CMC Crypto Fear &amp; Greed Index (0–100)</p>
            </div>
            <Gauge className="h-5 w-5 text-[#06B6D4]" />
          </div>
          {sentimentHistory.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sentimentHistory} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(val, _name, props) => [
                      `${val} (${props.payload.classification})`,
                      'Fear & Greed',
                    ]}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#06B6D4"
                    strokeWidth={2.5}
                    fill="url(#sentimentGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
              Historical sentiment series unavailable.
            </div>
          )}
        </div>
      </div>

      {/* Top Gainers & Losers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#16A34A]" />
            <h2 className="font-heading text-base font-bold text-[#0F172A]">Top Gainers (24h)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {topGainers.map((asset) => (
              <Link
                key={asset.id}
                to={`/asset/${asset.symbol}`}
                className="flex items-center justify-between py-2.5 hover:bg-slate-50 rounded-lg px-2 -mx-2 transition-colors"
              >
                <div>
                  <span className="font-semibold text-sm text-[#0F172A]">{asset.symbol}</span>
                  <span className="ml-2 text-xs text-[#64748B]">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-financial text-sm text-[#0F172A]">
                    {formatUsd(asset.price)}
                  </span>
                  <ChangePill value={asset.percentChange24h} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-[#DC2626]" />
            <h2 className="font-heading text-base font-bold text-[#0F172A]">Top Losers (24h)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {topLosers.map((asset) => (
              <Link
                key={asset.id}
                to={`/asset/${asset.symbol}`}
                className="flex items-center justify-between py-2.5 hover:bg-slate-50 rounded-lg px-2 -mx-2 transition-colors"
              >
                <div>
                  <span className="font-semibold text-sm text-[#0F172A]">{asset.symbol}</span>
                  <span className="ml-2 text-xs text-[#64748B]">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-financial text-sm text-[#0F172A]">
                    {formatUsd(asset.price)}
                  </span>
                  <ChangePill value={asset.percentChange24h} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Recent PulseDetect Signals + AI Brief */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#2563EB]" />
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Recent PulseDetect Signals
              </h2>
            </div>
            <Link to="/anomalies" className="text-xs font-semibold text-[#2563EB] hover:underline">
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
                  className="block rounded-lg border border-[#E2E8F0] p-3 hover:border-[#2563EB] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#0F172A]">{item.symbol}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.severity === 'high'
                            ? 'bg-red-100 text-[#DC2626]'
                            : 'bg-amber-100 text-[#D97706]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span className="font-financial text-xs font-semibold text-[#64748B]">
                      Score: {item.anomalyScore.toFixed(3)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#64748B] line-clamp-2">{item.explanation}</p>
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

        {/* AI Market Summary */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#06B6D4]" />
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  PulseAI Market Brief
                </h2>
              </div>
              <Link to="/ai" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Open PulseAI →
              </Link>
            </div>
            {aiBrief ? (
              <div className="space-y-2">
                <div className="max-h-64 overflow-y-auto rounded-lg bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#0F172A] whitespace-pre-wrap border border-[#E2E8F0]">
                  {aiBrief.answer}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  Grounded at {formatTimestamp(aiBrief.groundedAt)} • Model: {aiBrief.model}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#64748B]">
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
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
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

      {/* Market Activity Table */}
      {highestVolume.length > 0 && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-4 flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Market Activity Snapshot
            </h2>
            <Link to="/explorer" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Full Explorer →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">24h %</th>
                  <th className="px-5 py-3 text-right">24h Volume</th>
                  <th className="px-5 py-3 text-right">Market Cap</th>
                  <th className="px-5 py-3 text-right">Vol / MCap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {highestVolume.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link to={`/asset/${a.symbol}`} className="font-semibold text-[#0F172A] hover:text-[#2563EB]">
                        {a.name}{' '}
                        <span className="font-normal text-[#64748B]">({a.symbol})</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-right font-financial">{formatUsd(a.price)}</td>
                    <td className="px-5 py-3 text-right">
                      <ChangePill value={a.percentChange24h} />
                    </td>
                    <td className="px-5 py-3 text-right font-financial">
                      {formatCompactUsd(a.volume24h)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial">
                      {formatCompactUsd(a.marketCap)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-[#64748B]">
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
