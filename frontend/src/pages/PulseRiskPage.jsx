import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import {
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
} from '../utils/format';

/**
 * Experimental Market Activity & Dispersion Indicator (0-100):
 * Combines 24h absolute price swing, 7d swing magnitude, and turnover ratio.
 * Documented transparently on the page with explicit limitations.
 */
function computeRiskIndicators(asset, anomaly) {
  const abs24h = Math.abs(asset.percentChange24h ?? 0);
  const abs7d = Math.abs(asset.percentChange7d ?? 0);
  const turnoverPct = (asset.volumeToMarketCapRatio ?? 0) * 100;

  // Normalized sub-components (capped for bounded display)
  const moveScore = Math.min(abs24h / 20, 1) * 45;
  const swingScore = Math.min(abs7d / 40, 1) * 25;
  const turnoverScore = Math.min(turnoverPct / 40, 1) * 20;
  const anomalyBonus = anomaly?.isAnomaly ? 10 : 0;

  const experimentalIndex = Math.round(moveScore + swingScore + turnoverScore + anomalyBonus);

  let tier = 'Low';
  if (experimentalIndex >= 60) tier = 'Elevated';
  else if (experimentalIndex >= 35) tier = 'Moderate';

  return {
    abs24h,
    turnoverPct,
    experimentalIndex,
    tier,
  };
}

export function PulseRiskPage() {
  const listingsQuery = useQuery({
    queryKey: ['pulserisk-listings'],
    queryFn: () => fetchMarketListings({ limit: 50, sortBy: 'rank', sortDir: 'asc' }),
    staleTime: 60_000,
  });

  const anomaliesQuery = useQuery({
    queryKey: ['pulserisk-anomalies'],
    queryFn: () => fetchAnomalies({ contamination: 0.12 }),
    staleTime: 60_000,
  });

  const rows = useMemo(() => {
    const assets = listingsQuery.data?.data?.items ?? [];
    const anomalyMap = new Map(
      (anomaliesQuery.data?.data?.results ?? []).map((r) => [r.symbol.toUpperCase(), r])
    );

    return assets
      .map((asset) => {
        const anomaly = anomalyMap.get(asset.symbol.toUpperCase());
        const risk = computeRiskIndicators(asset, anomaly);
        return { asset, anomaly, risk };
      })
      .sort((a, b) => b.risk.experimentalIndex - a.risk.experimentalIndex);
  }, [listingsQuery.data, anomaliesQuery.data]);

  const meta = listingsQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            PulseRisk — Market Activity &amp; Risk Indicators
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Transparent price-swing, liquidity-proxy, and statistical outlier indicators for top 50 assets.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Methodology & Proxy Warning */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <div>
            <p className="font-semibold">Experimental Analytical Indicator — Read Assumptions</p>
            <p className="mt-1">
              The <strong>Volume-to-Market-Cap Ratio</strong> shown below is only a{' '}
              <em>turnover proxy</em>, not a direct measurement of order-book depth, slippage, or
              smart-contract risk. The experimental composite indicator (0–100) weights 24h price
              swing (45%), 7d swing (25%), turnover proxy (20%), and PulseDetect outlier status
              (10%). It is not a universal risk rating or financial advice.
            </p>
          </div>
        </div>
      </div>

      {listingsQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(listingsQuery.error)}
          onRetry={() => listingsQuery.refetch()}
        />
      )}

      {listingsQuery.isLoading ? (
        <TableSkeleton rows={10} />
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3 text-right">24h Move</th>
                  <th className="px-5 py-3 text-right">7d Move</th>
                  <th className="px-5 py-3 text-right">Market Cap</th>
                  <th className="px-5 py-3 text-right">Liquidity Proxy (Vol/MCap)</th>
                  <th className="px-5 py-3 text-right">Experimental Indicator</th>
                  <th className="px-5 py-3">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ asset, risk }) => (
                  <tr key={asset.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link
                        to={`/asset/${asset.symbol}`}
                        className="font-semibold text-[#0F172A] hover:text-[#2563EB]"
                      >
                        {asset.name}{' '}
                        <span className="font-normal text-[#64748B]">({asset.symbol})</span>
                      </Link>
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-financial font-semibold ${
                        (asset.percentChange24h ?? 0) >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatPercent(asset.percentChange24h)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-financial ${
                        (asset.percentChange7d ?? 0) >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {formatPercent(asset.percentChange7d)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial">
                      {formatCompactUsd(asset.marketCap)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-[#64748B]">
                      {formatRatioPercent(asset.volumeToMarketCapRatio)}
                    </td>
                    <td className="px-5 py-3 text-right font-financial font-bold text-[#0F172A]">
                      {risk.experimentalIndex} / 100
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          risk.tier === 'Elevated'
                            ? 'bg-red-100 text-[#DC2626]'
                            : risk.tier === 'Moderate'
                              ? 'bg-amber-100 text-[#D97706]'
                              : 'bg-emerald-100 text-[#16A34A]'
                        }`}
                      >
                        <ShieldAlert className="h-3 w-3" />
                        {risk.tier}
                      </span>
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
