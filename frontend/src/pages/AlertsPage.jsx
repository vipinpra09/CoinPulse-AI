import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bell } from 'lucide-react';
import { FreshnessBadge, TableSkeleton } from '../components/UiStates';
import { useTrading } from '../context/TradingContext';
import { fetchAnomalies } from '../services/api';

const WATCHED_SIGNALS = [
  {
    id: 'sig-1',
    strategy: 'BTC 50-Day Trend',
    message: 'BTC price & volume remain tracked against 50-day trend threshold on live CMC feed.',
    severity: 'info',
  },
  {
    id: 'sig-2',
    strategy: 'ETH Volatility Breakout',
    message: 'Monitoring ETH 24h volume-to-market-cap turnover for breakout confirmation.',
    severity: 'info',
  },
];

export function AlertsPage() {
  const { markTourStep } = useTrading();

  useEffect(() => {
    markTourStep(11);
  }, [markTourStep]);

  const anomaliesQuery = useQuery({
    queryKey: ['alerts-anomalies'],
    queryFn: () => fetchAnomalies({ onlyFlagged: 'true', contamination: 0.12 }),
    staleTime: 60_000,
  });

  const mlAlerts = anomaliesQuery.data?.data?.results ?? [];
  const meta = anomaliesQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            Watched Strategies &amp; Live Alerts
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Strategy notifications and PulseDetect ML outlier signals triggered on real CoinMarketCap data.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      <div className="space-y-2.5">
        {WATCHED_SIGNALS.map((sig) => (
          <div
            key={sig.id}
            className="flex items-start gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4"
          >
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
            <div>
              <p className="text-sm font-semibold text-white">{sig.strategy}</p>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">{sig.message}</p>
            </div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="mb-3 font-heading text-base font-bold text-white">
          PulseDetect Outlier Alerts ({mlAlerts.length})
        </h2>
        {anomaliesQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : mlAlerts.length === 0 ? (
          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 text-sm text-[#A1A1AA]">
            {anomaliesQuery.data?.data?.warning ||
              'No statistical anomaly alerts are active right now.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {mlAlerts.map((item) => (
              <Link
                key={item.symbol}
                to={`/asset/${item.symbol}`}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#27272A] bg-[#111114] p-4 hover:border-zinc-500"
              >
                <div className="flex items-start gap-3">
                  <Activity className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.symbol} — {item.label}
                    </p>
                    <p className="mt-1 text-xs text-[#A1A1AA]">{item.explanation}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded bg-[#18181B] px-2 py-1 font-financial text-xs text-zinc-300">
                  {item.anomalyScore.toFixed(3)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
