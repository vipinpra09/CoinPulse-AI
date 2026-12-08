import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bot, FlaskConical, Play } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useTrading } from '../context/TradingContext';
import { askPulseAI, fetchAssetQuotes } from '../services/api';
import { formatPercent, formatUsd } from '../utils/format';

const SAMPLE_PROMPTS = [
  'Test a 50-day trend strategy on BTC using current market structure.',
  'Evaluate momentum vs mean-reversion on ETH and SOL right now.',
  'Which assets have unusual volume-to-market-cap ratios today?',
];

export function BacktestPage() {
  const { markTourStep } = useTrading();
  const [symbol, setSymbol] = useState('BTC');
  const [strategy, setStrategy] = useState('50-Day Trend');
  const [question, setQuestion] = useState(SAMPLE_PROMPTS[0]);
  const [aiResult, setAiResult] = useState(null);

  useEffect(() => {
    markTourStep(8);
  }, [markTourStep]);

  const quotesQuery = useQuery({
    queryKey: ['backtest-quotes', symbol],
    queryFn: () => fetchAssetQuotes(symbol),
    enabled: Boolean(symbol),
  });

  const aiMutation = useMutation({
    mutationFn: (q) => askPulseAI({ question: q, focusSymbol: symbol }),
    onSuccess: (res) => setAiResult(res.data),
  });

  const horizons = quotesQuery.data?.data?.horizons ?? [];
  const price = quotesQuery.data?.data?.price;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-white">
          Test &amp; AI Backtester
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Inspect real CoinMarketCap multi-horizon performance and ask PulseAI to evaluate strategy conditions.
        </p>
      </div>

      {/* Strategy Tester Card */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <FlaskConical className="h-5 w-5 text-blue-400" />
          <h2 className="font-heading text-base font-bold text-white">
            Market Horizon Backtest Snapshot
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
          >
            {['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'AVAX', 'LINK', 'DOGE'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
          >
            <option value="50-Day Trend">50-Day Trend Following</option>
            <option value="Breakout Momentum">Volume-Confirmed Breakout</option>
            <option value="Mean Reversion">Oversold Mean Reversion</option>
          </select>

          <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm">
            <span className="text-[#A1A1AA]">Live Price</span>
            <span className="font-financial font-bold text-white">
              {price ? formatUsd(price) : 'Loading...'}
            </span>
          </div>
        </div>

        {horizons.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            {horizons.map((h) => (
              <div
                key={h.horizon}
                className="rounded-lg border border-[#27272A] bg-[#18181B] p-3 text-center"
              >
                <p className="text-xs text-[#A1A1AA]">{h.horizon}</p>
                <p
                  className={`mt-1 font-financial text-sm font-bold ${
                    h.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatPercent(h.changePercent)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Backtester */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-cyan-400" />
          <h2 className="font-heading text-base font-bold text-white">Ask PulseAI Backtester</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setQuestion(p);
                aiMutation.mutate(p);
              }}
              className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-500 hover:text-white"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
          />
          <button
            type="button"
            disabled={aiMutation.isPending}
            onClick={() => aiMutation.mutate(question)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {aiMutation.isPending ? 'Testing...' : 'Run AI Test'}
          </button>
        </div>

        {aiResult && (
          <div className="rounded-lg border border-[#1E293B] bg-[#0B1220] p-4">
            <MarkdownRenderer content={aiResult.answer} />
          </div>
        )}
      </div>
    </div>
  );
}
