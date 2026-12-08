import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Activity, Info, Play } from 'lucide-react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  EmptyState,
  ErrorBanner,
  FreshnessBadge,
  TableSkeleton,
} from '../components/UiStates';
import { fetchAnomalies, fetchMarketListings, runAnomalyAnalysis } from '../services/api';
import { extractErrorMessage, formatPercent, formatRatioPercent } from '../utils/format';

export function PulseDetectPage() {
  const [contamination, setContamination] = useState(0.12);
  const [onlyFlagged, setOnlyFlagged] = useState(true);
  const [overrideData, setOverrideData] = useState(null);

  const anomaliesQuery = useQuery({
    queryKey: ['anomalies-page', contamination],
    queryFn: () => fetchAnomalies({ contamination }),
    staleTime: 60_000,
  });

  const listingsQuery = useQuery({
    queryKey: ['market-listings-for-scatter'],
    queryFn: () => fetchMarketListings({ limit: 100 }),
    staleTime: 60_000,
  });

  const rerunMutation = useMutation({
    mutationFn: () => runAnomalyAnalysis({ contamination }),
    onSuccess: (res) => setOverrideData(res),
  });

  const activeResponse = overrideData || anomaliesQuery.data;
  const payload = activeResponse?.data;
  const meta = activeResponse?.meta;
  const results = payload?.results ?? [];
  const summary = payload?.summary;

  const displayedResults = onlyFlagged ? results.filter((r) => r.isAnomaly) : results;

  const assetMap = new Map(
    (listingsQuery.data?.data?.items ?? []).map((a) => [a.symbol.toUpperCase(), a])
  );

  const normalPoints = [];
  const anomalyPoints = [];

  results.forEach((r) => {
    const asset = assetMap.get(r.symbol.toUpperCase());
    if (!asset) return;
    const pt = {
      symbol: r.symbol,
      change24h: Number((asset.percentChange24h ?? 0).toFixed(2)),
      volMcapPct: Number(((asset.volumeToMarketCapRatio ?? 0) * 100).toFixed(2)),
      score: r.anomalyScore,
    };
    if (r.isAnomaly) anomalyPoints.push(pt);
    else normalPoints.push(pt);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            PulseDetect — ML Anomaly Detection
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Scikit-learn Isolation Forest cross-sectional outlier detection across top 100 CMC assets.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-3 text-sm font-medium text-[#0F172A]">
            <span>Contamination ({Math.round(contamination * 100)}%):</span>
            <input
              type="range"
              min="0.05"
              max="0.25"
              step="0.01"
              value={contamination}
              onChange={(e) => {
                setContamination(Number(e.target.value));
                setOverrideData(null);
              }}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyFlagged}
              onChange={(e) => setOnlyFlagged(e.target.checked)}
              className="rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
            />
            Show flagged anomalies only
          </label>
        </div>

        <button
          type="button"
          onClick={() => rerunMutation.mutate()}
          disabled={rerunMutation.isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {rerunMutation.isPending ? 'Running Model...' : 'Run Fresh Analysis'}
        </button>
      </div>

      {payload?.warning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {payload.warning}
        </div>
      )}

      {anomaliesQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(anomaliesQuery.error)}
          onRetry={() => anomaliesQuery.refetch()}
        />
      )}

      {/* Summary & Honesty Note */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#64748B]">Assets Analyzed</p>
            <p className="mt-1 font-financial text-2xl font-bold text-[#0F172A]">
              {summary.totalAnalyzed}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#64748B]">Outliers Flagged</p>
            <p className="mt-1 font-financial text-2xl font-bold text-[#DC2626]">
              {summary.anomalyCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#64748B]">Model Configuration</p>
            <p className="mt-1 font-mono text-xs font-semibold text-[#0F172A]">{summary.model}</p>
          </div>
        </div>
      )}

      {/* Scatter Plot */}
      {normalPoints.length + anomalyPoints.length > 0 && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-3">
            <h2 className="font-heading text-base font-bold text-[#0F172A]">
              Cross-Market Activity Map (24h % Change vs Vol/MCap %)
            </h2>
            <p className="text-xs text-[#64748B]">
              Blue = normal peer cluster • Red = Isolation Forest statistical outliers
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  type="number"
                  dataKey="change24h"
                  name="24h Change"
                  unit="%"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  type="number"
                  dataKey="volMcapPct"
                  name="Vol/MCap"
                  unit="%"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <ZAxis range={[50, 50]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload: tipPayload }) => {
                    if (!active || !tipPayload?.length) return null;
                    const d = tipPayload[0].payload;
                    return (
                      <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs shadow-md">
                        <p className="font-bold text-[#0F172A]">{d.symbol}</p>
                        <p>24h Change: {formatPercent(d.change24h)}</p>
                        <p>Vol/MCap: {d.volMcapPct}%</p>
                        <p>Anomaly Score: {d.score.toFixed(3)}</p>
                      </div>
                    );
                  }}
                />
                <Scatter name="Normal" data={normalPoints} fill="#2563EB" fillOpacity={0.55} />
                <Scatter name="Outlier" data={anomalyPoints} fill="#DC2626" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Results List */}
      {anomaliesQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : displayedResults.length === 0 ? (
        <EmptyState
          title="No anomalies to display"
          description="Try unchecking 'Show flagged anomalies only' or adjusting the contamination threshold."
        />
      ) : (
        <div className="space-y-3">
          {displayedResults.map((item) => {
            const asset = assetMap.get(item.symbol.toUpperCase());
            return (
              <div
                key={item.symbol}
                className="rounded-xl border border-[#E2E8F0] bg-white p-4 transition-colors hover:border-slate-300"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Activity
                      className={`h-4 w-4 ${
                        item.isAnomaly ? 'text-[#DC2626]' : 'text-[#16A34A]'
                      }`}
                    />
                    <Link
                      to={`/asset/${item.symbol}`}
                      className="font-heading text-base font-bold text-[#0F172A] hover:text-[#2563EB]"
                    >
                      {item.name || item.symbol}{' '}
                      <span className="font-normal text-[#64748B]">({item.symbol})</span>
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.severity === 'high'
                          ? 'bg-red-100 text-[#DC2626]'
                          : item.severity === 'moderate'
                            ? 'bg-amber-100 text-[#D97706]'
                            : 'bg-emerald-100 text-[#16A34A]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    {asset && (
                      <>
                        <span className="font-financial text-[#64748B]">
                          24h: {formatPercent(asset.percentChange24h)}
                        </span>
                        <span className="font-financial text-[#64748B]">
                          Vol/MCap: {formatRatioPercent(asset.volumeToMarketCapRatio)}
                        </span>
                      </>
                    )}
                    <span className="rounded bg-slate-100 px-2 py-1 font-financial font-semibold text-[#0F172A]">
                      Score: {item.anomalyScore.toFixed(3)}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-sm text-[#64748B]">{item.explanation}</p>

                {item.unusualFeatures.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.unusualFeatures.map((uf) => (
                      <span
                        key={uf.feature}
                        className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F172A]"
                      >
                        {uf.label}:{' '}
                        <strong className="font-financial text-[#2563EB]">
                          {uf.zScore != null ? `${uf.zScore > 0 ? '+' : ''}${uf.zScore}σ` : uf.direction}
                        </strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ML Honesty Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <div>
          <strong className="text-[#0F172A]">How to interpret PulseDetect:</strong> Isolation Forest
          identifies observations that differ statistically from the broader cross-market peer group
          (e.g., unusually high volume-to-market-cap turnover or sharp price swings). Feature
          attributions are computed separately via z-scores. An anomaly flag is{' '}
          <strong>not</strong> a prediction of future price direction or a trading recommendation.
        </div>
      </div>
    </div>
  );
}
