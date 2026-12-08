import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BookOpen,
  Bot,
  Compass,
  LayoutDashboard,
  Menu,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { CoinPulseLogo } from '../components/Logo';
import { fetchHealth } from '../services/api';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/explorer', label: 'Market Explorer', icon: Compass },
  { to: '/anomalies', label: 'PulseDetect', icon: Activity },
  { to: '/ai', label: 'PulseAI', icon: Bot },
  { to: '/scanner', label: 'PulseScan', icon: SlidersHorizontal },
  { to: '/risk', label: 'PulseRisk', icon: ShieldAlert },
  { to: '/watchlist', label: 'Watchlist', icon: Star },
  { to: '/methodology', label: 'Methodology', icon: BookOpen },
];

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  const healthQuery = useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
    retry: 1,
  });

  const mlStatus = healthQuery.data?.data?.mlService?.status;
  const cmcMode = healthQuery.data?.data?.cmcMode;

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const trimmed = quickSearch.trim();
    if (!trimmed) return;
    navigate(`/explorer?search=${encodeURIComponent(trimmed)}`);
    setQuickSearch('');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#2563EB] text-white shadow-sm'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1220] text-white">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <NavLink to="/" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
          <CoinPulseLogo className="h-9 w-9 shrink-0" />
          <div>
            <span className="font-heading text-lg font-extrabold tracking-tight text-white">
              CoinPulse
            </span>
            <p className="text-[11px] text-slate-400">Market Intelligence</p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
        <div className="flex items-center justify-between">
          <span>CMC Data</span>
          <span className="font-mono text-[11px] text-slate-200">
            {cmcMode === 'authenticated-pro-api' ? 'Pro API' : 'Public API'}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span>PulseDetect ML</span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              mlStatus === 'ok' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                mlStatus === 'ok' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {mlStatus === 'ok' ? 'Online' : 'Standby'}
          </span>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          Independent market intelligence tool. Not financial advice.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#0F172A] hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={handleQuickSearch} className="relative w-56 sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search symbol or coin (e.g. BTC)..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </form>
          </div>

          <div className="hidden items-center gap-2 text-xs text-[#64748B] sm:flex">
            <span className="font-medium text-[#0F172A]">Read the Market.</span>
            <span>Understand the Signal.</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
