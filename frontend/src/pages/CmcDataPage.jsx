import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Database, RefreshCw } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { fetchCmcLogs } from '../services/api';
import { formatTimestamp } from '../utils/format';

export function CmcDataPage() {
  const { markTourStep } = useTrading();

  useEffect(() => {
    markTourStep(12);
  }, [markTourStep]);

  const logsQuery = useQuery({
    queryKey: ['cmc-call-logs'],
    queryFn: fetchCmcLogs,
    refetchInterval: 15_000,
  });

  const logs = logsQuery.data?.data?.logs ?? [];
  const mode = logsQuery.data?.data?.mode;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            CoinMarketCap API Call Log
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Every live request CoinPulse made to CoinMarketCap, with status, latency, credit count, and response metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => logsQuery.refetch()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#18181B]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${logsQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 text-xs text-[#A1A1AA]">
        <Database className="h-4 w-4 text-blue-400" />
        <span>
          Active Mode:{' '}
          <strong className="font-mono text-white">{mode || 'checking...'}</strong> • Total
          Recorded Calls: <strong className="font-financial text-white">{logs.length}</strong>
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111114]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#27272A] bg-[#18181B] text-xs uppercase text-[#A1A1AA]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Endpoint</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Latency</th>
              <th className="px-4 py-3 text-right">Credits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#27272A]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#A1A1AA]">
                  No uncached CMC requests recorded in this server instance yet. Visit Dashboard or Markets to trigger live calls.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#16161A]">
                  <td className="px-4 py-3 text-xs text-[#A1A1AA]">
                    {formatTimestamp(log.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-white">{log.endpoint}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        log.status >= 200 && log.status < 300
                          ? 'bg-emerald-950 text-emerald-300'
                          : 'bg-red-950 text-red-300'
                      }`}
                    >
                      {log.status || 'ERR'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-financial text-xs text-zinc-300">
                    {log.latencyMs} ms
                  </td>
                  <td className="px-4 py-3 text-right font-financial text-xs text-zinc-300">
                    {log.creditCount ?? 1}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
