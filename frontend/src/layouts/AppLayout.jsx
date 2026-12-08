import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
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
  Home,
  Menu,
  Scale,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { CoinPulseLogo } from '../components/Logo';
import { useTrading } from '../context/TradingContext';
import { fetchAnomalies, fetchHealth } from '../services/api';
import { formatUsd } from '../utils/format';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { balance, journal, resetDemo } = useTrading();

  const healthQuery = useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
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

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#18181B] text-white border border-[#27272A]'
        : 'text-[#A1A1AA] hover:bg-[#141418] hover:text-white border border-transparent'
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
        <span className="rounded-full bg-white px-1.5 py-0.5 font-financial text-[10px] font-bold text-[#09090B]">
          {badge}
        </span>
      )}
    </NavLink>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#09090B] border-r border-[#27272A] text-[#FAFAFA]">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#27272A]">
        <NavLink
          to="/"
          className="flex items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <CoinPulseLogo className="h-7 w-7 shrink-0" />
          <span className="font-heading text-base font-extrabold tracking-tight text-white">
            CoinPulse
          </span>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        <div className="space-y-1">
          {renderLink('/', 'Start here', Compass, null, true)}
          {renderLink('/edge-check', 'Edge Check', Scale)}
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Practice
          </p>
          <div className="space-y-0.5">
            {renderLink('/explorer', 'Markets', TrendingUp)}
            {renderLink('/portfolio', 'Portfolio', Wallet)}
            {renderLink('/backtest', 'Test', FlaskConical)}
            {renderLink('/strategies', 'Strategies', Bookmark)}
            {renderLink('/alerts', 'Alerts', Bell, alertCount)}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Journal
          </p>
          <div className="space-y-0.5">
            {renderLink('/dashboard', 'Dashboard', Home)}
            {renderLink('/journal', 'Journal', BookOpen, journal.length)}
            {renderLink('/analytics', 'Analytics', BarChart3)}
          </div>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Data &amp; AI
          </p>
          <div className="space-y-0.5">
            {renderLink('/cmc-data', 'CMC data', Database)}
            {renderLink('/anomalies', 'PulseDetect', Activity)}
            {renderLink('/ai', 'PulseAI', Bot)}
            {renderLink('/scanner', 'PulseScan', SlidersHorizontal)}
          </div>
        </div>
      </nav>

      <div className="border-t border-[#27272A] px-4 py-3 text-xs text-[#A1A1AA]">
        <div className="flex items-center justify-between">
          <span>Practice Cash</span>
          <span className="font-financial font-semibold text-white">{formatUsd(balance)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span>Feed</span>
          <span className="font-mono text-[11px] text-emerald-400">
            {cmcMode === 'authenticated-pro-api' ? 'CMC Pro Live' : 'CMC Public'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <aside className="hidden w-56 shrink-0 lg:block">{sidebarContent}</aside>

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
        {/* Top Demo Banner matching PaperEdge */}
        <header className="sticky top-0 z-30 border-b border-[#27272A] bg-[#09090B]/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 rounded-xl border border-[#27272A] bg-[#111114] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[#27272A] p-1.5 text-zinc-300 hover:bg-zinc-800 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                <strong className="text-white">Live on real CoinMarketCap data</strong> with Neon
                PostgreSQL persistence. Trade with practice money, add holdings, and start bots —
                saved in this browser.
              </p>
            </div>
            <button
              type="button"
              onClick={resetDemo}
              className="shrink-0 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors"
            >
              Reset demo
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
