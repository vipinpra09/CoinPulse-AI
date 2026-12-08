import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Bookmark,
  Compass,
  Database,
  FlaskConical,
  GitCompare,
  Home,
  Menu,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { CoinPulseLogo } from '../components/Logo';
import { useTrading } from '../context/TradingContext';
import { fetchAnomalies, fetchHealth, fetchMarketOverview } from '../services/api';
import { formatPercent, formatUsd } from '../utils/format';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { balance, journal, resetDemo } = useTrading();

  const healthQuery = useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
    retry: 1,
  });

  const overviewQuery = useQuery({
    queryKey: ['ticker-overview'],
    queryFn: fetchMarketOverview,
    staleTime: 60_000,
    retry: 1,
  });

  const anomaliesQuery = useQuery({
    queryKey: ['sidebar-anomalies-count'],
    queryFn: () => fetchAnomalies({ onlyFlagged: 'true', contamination: 0.12 }),
    staleTime: 60_000,
    retry: 1,
  });

  const alertCount = (anomaliesQuery.data?.data?.results?.length ?? 0) + 2;
  const cmcMode = healthQuery.data?.data?.cmcMode;
  const ov = overviewQuery.data?.data?.overview;
  const sentiment = overviewQuery.data?.data?.sentiment;
  const topCoins = (overviewQuery.data?.data?.highestVolume ?? []).slice(0, 3);

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] text-[#09090B] font-semibold shadow-sm shadow-amber-950/50'
        : 'text-zinc-400 hover:bg-[#161512] hover:text-[#FBBF24]'
    }`;

  const renderLink = (to, label, Icon, badge = null, end = false) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={navLinkClass}
      onClick={() => setMobileOpen(false)}
    >
      <span className="flex items-center gap-3">
        <Icon className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </span>
      {badge !== null && (
        <span className="rounded-full bg-[#FBBF24] px-1.5 py-0.5 font-financial text-[10px] font-bold text-[#09090B]">
          {badge}
        </span>
      )}
    </NavLink>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#09090B] border-r border-[#2A2418] text-[#FAFAFA]">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2418]">
        <NavLink
          to="/"
          className="flex items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <CoinPulseLogo className="h-8 w-8 shrink-0" />
          <div>
            <span className="font-heading text-base font-extrabold tracking-tight text-white">
              COINPULSE <span className="text-[#22D3EE]">AI</span>
            </span>
            <p className="text-[10px] text-[#FBBF24] font-medium">Read the Signal</p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <div className="space-y-1">
          {renderLink('/hub', 'Command Hub', Compass, null, true)}
          {renderLink('/dashboard', 'Market Pulse', Home)}
          {renderLink('/compare', 'Asset Compare', GitCompare)}
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Intelligence
          </p>
          <div className="space-y-0.5">
            {renderLink('/anomalies', 'PulseDetect ML', Activity)}
            {renderLink('/ai', 'PulseAI Research', Bot)}
            {renderLink('/scanner', 'PulseScan', SlidersHorizontal)}
            {renderLink('/risk', 'PulseRisk', ShieldAlert)}
            {renderLink('/alerts', 'Signal Alerts', Bell, alertCount)}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Practice &amp; Edge
          </p>
          <div className="space-y-0.5">
            {renderLink('/explorer', 'Markets & Trade', TrendingUp)}
            {renderLink('/portfolio', 'Portfolio', Wallet)}
            {renderLink('/edge-check', 'Edge Check', Scale)}
            {renderLink('/journal', 'Trade Journal', BookOpen, journal.length)}
            {renderLink('/analytics', 'Analytics', BarChart3)}
            {renderLink('/backtest', 'AI Backtester', FlaskConical)}
            {renderLink('/strategies', 'Strategy Bots', Bookmark)}
            {renderLink('/watchlist', 'Watchlist', Star)}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Telemetry
          </p>
          <div className="space-y-0.5">
            {renderLink('/cmc-data', 'CMC API Log', Database)}
            {renderLink('/methodology', 'Methodology', BookOpen)}
          </div>
        </div>
      </nav>

      <div className="border-t border-[#2A2418] px-4 py-3 text-xs text-zinc-400">
        <div className="flex items-center justify-between">
          <span>Practice Cash</span>
          <span className="font-financial font-semibold text-[#FBBF24]">{formatUsd(balance)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span>Data Feed</span>
          <span className="font-mono text-[11px] text-[#D4AF37]">
            {cmcMode === 'authenticated-pro-api' ? 'CMC Pro Live' : 'CMC Public'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0A0A0D] text-[#FAFAFA]">
      <aside className="hidden w-60 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Live Market Pulse Ticker Strip */}
        <div className="border-b border-[#2A2418] bg-[#09090B] px-4 py-2 text-xs sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              {topCoins.map((c) => (
                <Link
                  key={c.symbol}
                  to={`/asset/${c.symbol}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#FBBF24]"
                >
                  <span className="font-semibold text-white">{c.symbol}</span>
                  <span className="font-financial text-zinc-300">{formatUsd(c.price)}</span>
                  <span
                    className={`font-financial text-[11px] ${
                      (c.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {formatPercent(c.percentChange24h)}
                  </span>
                </Link>
              ))}
              {ov && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-zinc-400">
                  <span>BTC Dom:</span>
                  <strong className="font-financial text-white">
                    {ov.btcDominance?.toFixed(1)}%
                  </strong>
                </span>
              )}
              {sentiment && (
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <span>Fear &amp; Greed:</span>
                  <strong className="font-financial text-[#FBBF24]">
                    {sentiment.value}/100 ({sentiment.classification})
                  </strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetDemo}
                className="rounded-md border border-[#2A2418] bg-[#121216] px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:border-[#FBBF24] hover:text-[#FBBF24]"
              >
                Reset demo
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[#2A2418] p-1 text-zinc-300 hover:bg-zinc-800 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
