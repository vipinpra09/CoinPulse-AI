import { useEffect } from 'react';
import { Pause, Play } from 'lucide-react';
import { useTrading } from '../context/TradingContext';
import { formatUsd } from '../utils/format';

export function StrategiesPage() {
  const { bots, toggleBot, markTourStep } = useTrading();

  useEffect(() => {
    markTourStep(9);
  }, [markTourStep]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-white">
          Strategies &amp; Demo Bots
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Automated practice-money strategy bots running against live CoinMarketCap price feeds.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {bots.map((bot) => {
          const isRunning = bot.status === 'running';
          return (
            <div
              key={bot.id}
              className="rounded-xl border border-[#27272A] bg-[#111114] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-white">{bot.name}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        isRunning
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {bot.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    Asset: {bot.symbol} • Strategy: {bot.strategy}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleBot(bot.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    isRunning
                      ? 'border border-[#27272A] bg-[#18181B] text-white hover:bg-zinc-800'
                      : 'bg-white text-[#09090B] hover:bg-zinc-200'
                  }`}
                >
                  {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isRunning ? 'Pause Bot' : 'Start Bot'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-lg border border-[#27272A] bg-[#18181B] p-3 text-xs">
                <div>
                  <p className="text-[#A1A1AA]">Allocation</p>
                  <p className="mt-0.5 font-financial font-bold text-white">
                    {formatUsd(bot.allocationUsd)}
                  </p>
                </div>
                <div>
                  <p className="text-[#A1A1AA]">Trades</p>
                  <p className="mt-0.5 font-financial font-bold text-white">{bot.tradesExecuted}</p>
                </div>
                <div>
                  <p className="text-[#A1A1AA]">Sim PnL</p>
                  <p className="mt-0.5 font-financial font-bold text-emerald-400">
                    +{formatUsd(bot.simulatedPnlUsd)}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#A1A1AA]">{bot.lastAction}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
