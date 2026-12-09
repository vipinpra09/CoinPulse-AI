import { useEffect, useState } from 'react';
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
import { useTrading } from '../context/TradingContext';
import { fetchAnomalies, fetchMarketListings, runAnomalyAnalysis } from '../services/api';
import { extractErrorMessage, formatPercent, formatRatioPercent } from '../utils/format';

export function PulseDetectPage() {
  const { markTourStep } = useTrading();
  const [contamination, setContamination] = useState(0.12);
  const [onlyFlagged, setOnlyFlagged] = useState(true);
  const [overrideData, setOverrideData] = useState(null);

  useEffect(() => {
    markTourStep(10);
  }, [markTourStep]);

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
          <h1 className="font-heading text-2xl font-extrabold text-white">
            PulseDetect — ML Anomaly Detection
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Scikit-learn Isolation Forest cross-sectional outlier detection across top 100 CMC assets.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-[#2A2418] bg-[#121216] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-3 text-sm font-medium text-white">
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
              className="accent-[#F59E0B]"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={onlyFlagged}
              onChange={(e) => setOnlyFlagged(e.target.checked)}
              className="rounded border-zinc-600 bg-[#18181B] accent-[#F59E0B]"
            />
            Show flagged anomalies only
          </label>
        </div>

        <button
          type="button"
          onClick={() => rerunMutation.mutate()}
          disabled={rerunMutation.isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-4 py-2 text-xs font-bold text-[#09090B] hover:brightness-110 disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {rerunMutation.isPending ? 'Running Model...' : 'Run Fresh Analysis'}
        </button>
      </div>

      {payload?.warning && (
        <div className="rounded-xl border border-amber-800/60 bg-amber-950/30 p-4 text-sm text-amber-200">
          {payload.warning}
        </div>
      )}

      {anomaliesQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(anomaliesQuery.error)}
          onRetry={() => anomaliesQuery.refetch()}
        />
      )}

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#2A2418] bg-[#121216] p-4">
            <p className="text-xs font-semibold uppercase text-zinc-400">Assets Analyzed</p>
            <p className="mt-1 font-financial text-2xl font-bold text-white">
              {summary.totalAnalyzed}
            </p>
          </div>
          <div className="rounded-xl border border-[#2A2418] bg-[#121216] p-4">
            <p className="text-xs font-semibold uppercase text-zinc-400">Outliers Flagged</p>
            <p className="mt-1 font-financial text-2xl font-bold text-red-400">
              {summary.anomalyCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#2A2418] bg-[#121216] p-4">
            <p className="text-xs font-semibold uppercase text-zinc-400">Model Configuration</p>
            <p className="mt-1.5 font-heading text-sm font-bold text-[#FBBF24]">
              {summary.model?.includes('150')
                ? 'Isolation Forest · 150 Trees'
                : 'Isolation Forest · 100 Trees'}
            </p>
            <p className="mt-0.5 text-xs text-zinc-400">
              RobustScaler · 6 cross-market features
            </p>
          </div>
        </div>
      )}

      {normalPoints.length + anomalyPoints.length > 0 && (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
          <div className="mb-3">
            <h2 className="font-heading text-base font-bold text-white">
              Cross-Market Activity Map (24h % Change vs Vol/MCap %)
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Blue = normal peer cluster • Red = Isolation Forest statistical outliers
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis
                  type="number"
                  dataKey="change24h"
                  name="24h Change"
                  unit="%"
                  tick={{ fontSize: 12, fill: '#A1A1AA' }}
                />
                <YAxis
                  type="number"
                  dataKey="volMcapPct"
                  name="Vol/MCap"
                  unit="%"
                  tick={{ fontSize: 12, fill: '#A1A1AA' }}
                />
                <ZAxis range={[50, 50]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload: tipPayload }) => {
                    if (!active || !tipPayload?.length) return null;
                    const d = tipPayload[0].payload;
                    return (
                      <div className="rounded-lg border border-[#27272A] bg-[#111114] p-2.5 text-xs text-white shadow-md">
                        <p className="font-bold">{d.symbol}</p>
                        <p>24h Change: {formatPercent(d.change24h)}</p>
                        <p>Vol/MCap: {d.volMcapPct}%</p>
                        <p>Anomaly Score: {d.score.toFixed(3)}</p>
                      </div>
                    );
                  }}
                />
                <Scatter name="Normal" data={normalPoints} fill="#3B82F6" fillOpacity={0.6} />
                <Scatter name="Outlier" data={anomalyPoints} fill="#EF4444" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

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
                className="rounded-xl border border-[#27272A] bg-[#111114] p-4 transition-colors hover:border-zinc-500"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Activity
                      className={`h-4 w-4 ${
                        item.isAnomaly ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    />
                    <Link
                      to={`/asset/${item.symbol}`}
                      className="font-heading text-base font-bold text-white hover:text-blue-400"
                    >
                      {item.name || item.symbol}{' '}
                      <span className="font-normal text-[#A1A1AA]">({item.symbol})</span>
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.severity === 'high'
                          ? 'bg-red-950 text-red-300'
                          : item.severity === 'moderate'
                            ? 'bg-amber-950 text-amber-300'
                            : 'bg-emerald-950 text-emerald-300'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    {asset && (
                      <>
                        <span className="font-financial text-[#A1A1AA]">
                          24h: {formatPercent(asset.percentChange24h)}
                        </span>
                        <span className="font-financial text-[#A1A1AA]">
                          Vol/MCap: {formatRatioPercent(asset.volumeToMarketCapRatio)}
                        </span>
                      </>
                    )}
                    <span className="rounded bg-[#18181B] px-2 py-1 font-financial font-semibold text-white">
                      Score: {item.anomalyScore.toFixed(3)}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-sm text-[#A1A1AA]">{item.explanation}</p>

                {item.unusualFeatures.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.unusualFeatures.map((uf) => (
                      <span
                        key={uf.feature}
                        className="rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs text-white"
                      >
                        {uf.label}:{' '}
                        <strong className="font-financial text-blue-400">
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

      <div className="flex items-start gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 text-xs leading-relaxed text-[#A1A1AA]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <div>
          <strong className="text-white">How to interpret PulseDetect:</strong> Isolation Forest
          identifies observations that differ statistically from the broader cross-market peer group.
          Feature attributions are computed separately via z-scores. An anomaly flag is{' '}
          <strong className="text-white">not</strong> a prediction of future price direction.
        </div>
      </div>
    </div>
  );
}
