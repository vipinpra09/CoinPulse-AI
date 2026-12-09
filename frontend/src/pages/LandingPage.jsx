import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Bot,
  Database,
  GitCompare,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { CoinPulseLogo } from '../components/Logo';
import { fetchMarketOverview } from '../services/api';
import { formatCompactUsd, formatPercent, formatUsd } from '../utils/format';

const PILLARS = [
  {
    title: 'PulseDetect ML',
    description:
      'Scikit-learn Isolation Forest scans top 100 assets for unusual volume spikes and price-to-market-cap outliers.',
    icon: Activity,
    to: '/anomalies',
    badge: 'Machine Learning',
  },
  {
    title: 'PulseAI Research',
    description:
      'Gemini-powered market assistant strictly grounded in live CoinMarketCap snapshots—zero fabricated figures.',
    icon: Bot,
    to: '/ai',
    badge: 'Grounded AI',
  },
  {
    title: 'Practice Trading & Portfolio',
    description:
      'Trade Long, Short, or Spot with $100K simulated capital, pre-trade liquidation previews, and live PnL tracking.',
    icon: TrendingUp,
    to: '/explorer',
    badge: 'Risk-Free',
  },
  {
    title: 'Edge Check & Journal',
    description:
      'Test your discipline against 2,000 randomized traders and audit every closed trade by strategy and habit.',
    icon: Scale,
    to: '/edge-check',
    badge: 'Analytics',
  },
  {
    title: 'Asset Compare Matrix',
    description:
      'Compare up to 3 cryptocurrencies side-by-side across liquidity proxies, multi-horizon returns, and ML scores.',
    icon: GitCompare,
    to: '/compare',
    badge: 'Comparison',
  },
  {
    title: 'CMC API Telemetry',
    description:
      'Full transparency into every CoinMarketCap Pro API call with latency, status codes, and credit counts.',
    icon: Database,
    to: '/cmc-data',
    badge: 'Live Data',
  },
];

export function LandingPage() {
  const overviewQuery = useQuery({
    queryKey: ['landing-overview'],
    queryFn: fetchMarketOverview,
    staleTime: 60_000,
    retry: 1,
  });

  const ov = overviewQuery.data?.data?.overview;
  const sentiment = overviewQuery.data?.data?.sentiment;
  const topAssets = (overviewQuery.data?.data?.highestVolume ?? []).slice(0, 3);

  return (
    <div className="min-h-screen bg-[#0A0A0D] text-[#FAFAFA]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#2A2418] bg-[#09090B]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <CoinPulseLogo className="h-9 w-9" />
            <div>
              <span className="font-heading text-base font-extrabold tracking-tight text-white">
                COINPULSE <span className="text-[#22D3EE]">AI</span>
              </span>
              <p className="text-[10px] font-medium text-[#FBBF24]">Crypto Intelligence</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-zinc-400 md:flex">
            <a href="#features" className="hover:text-[#FBBF24] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#FBBF24] transition-colors">
              How It Works
            </a>
            <Link to="/dashboard" className="hover:text-[#FBBF24] transition-colors">
              Market Pulse
            </Link>
            <Link to="/methodology" className="hover:text-[#FBBF24] transition-colors">
              Methodology
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/hub"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-4 py-2 text-xs font-bold text-[#09090B] hover:brightness-110 transition-all"
            >
              Launch App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#2A2418]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/50 bg-amber-950/40 px-3.5 py-1 text-xs font-semibold text-[#FBBF24]">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by CoinMarketCap Pro API · Scikit-learn · Gemini AI
            </span>

            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              Read the Market.{' '}
              <span className="bg-gradient-to-r from-[#FBBF24] via-[#F59E0B] to-[#D4AF37] bg-clip-text text-transparent">
                Understand the Signal.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-300">
              Stop guessing from raw price tickers. CoinPulse AI combines live CoinMarketCap
              market data, ML anomaly detection, grounded AI research, and risk-free practice
              trading so you can prove your edge before risking real capital.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/hub"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-6 py-3 text-sm font-bold text-[#09090B] shadow-lg shadow-amber-950/40 hover:brightness-110"
              >
                Enter Command Hub
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-[#2A2418] bg-[#121216] px-6 py-3 text-sm font-bold text-white hover:border-[#FBBF24]"
              >
                Open Market Pulse
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                No login required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-[#FBBF24]" />
                Live CMC Pro Feed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-[#22D3EE]" />
                Grounded AI Research
              </span>
            </div>
          </div>

          {/* Live Market Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#2A2418] bg-[#121216]/95 shadow-2xl shadow-black/70">
              <div className="h-1 w-full bg-gradient-to-r from-[#D4AF37] via-[#FBBF24] to-[#22D3EE]" />
              <div className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#2A2418] pb-3">
                <span className="font-heading text-sm font-bold text-white">
                  Live Market Pulse
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#FBBF24]">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  CMC Live
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#2A2418] bg-[#0B0B0E] p-3.5">
                  <p className="text-[11px] text-zinc-400">Global Market Cap</p>
                  <p className="mt-1 font-financial text-lg font-bold text-white">
                    {ov ? formatCompactUsd(ov.totalMarketCap) : 'Loading...'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#2A2418] bg-[#0B0B0E] p-3.5">
                  <p className="text-[11px] text-zinc-400">24h Volume</p>
                  <p className="mt-1 font-financial text-lg font-bold text-white">
                    {ov ? formatCompactUsd(ov.totalVolume24h) : 'Loading...'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#2A2418] bg-[#0B0B0E] p-3.5">
                  <p className="text-[11px] text-zinc-400">BTC Dominance</p>
                  <p className="mt-1 font-financial text-lg font-bold text-[#FBBF24]">
                    {ov ? `${ov.btcDominance?.toFixed(2)}%` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#2A2418] bg-[#0B0B0E] p-3.5">
                  <p className="text-[11px] text-zinc-400">Fear &amp; Greed</p>
                  <p className="mt-1 font-financial text-lg font-bold text-[#22D3EE]">
                    {sentiment ? `${sentiment.value}/100` : '—'}
                  </p>
                </div>
              </div>

              {topAssets.length > 0 && (
                <div className="space-y-2 border-t border-[#2A2418] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Top Volume Leaders
                  </p>
                  {topAssets.map((a) => (
                    <Link
                      key={a.symbol}
                      to={`/asset/${a.symbol}`}
                      className="flex items-center justify-between rounded-lg bg-[#0B0B0E] px-3 py-2 text-xs hover:border-[#D4AF37] border border-transparent transition-colors"
                    >
                      <span className="font-semibold text-white">
                        {a.name} <span className="text-zinc-500">({a.symbol})</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-financial text-zinc-200">{formatUsd(a.price)}</span>
                        <span
                          className={`font-financial font-semibold ${
                            (a.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatPercent(a.percentChange24h)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
            Platform Capabilities
          </p>
          <h2 className="font-heading text-3xl font-extrabold text-white">
            Everything you need to analyze, test, and verify.
          </h2>
          <p className="text-sm text-zinc-400">
            Built for everyday crypto users who want transparent data, statistical context, and
            disciplined practice tools.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.to}
                className="group flex flex-col justify-between rounded-xl border border-[#2A2418] bg-[#121216] p-5 transition-all hover:border-[#D4AF37] hover:bg-[#171612]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md border border-[#2A2418] bg-[#1B1810] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FBBF24]">
                      {item.badge}
                    </span>
                    <Icon className="h-5 w-5 text-zinc-400 group-hover:text-[#FBBF24]" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#D4AF37] group-hover:text-[#FBBF24]">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-[#2A2418] bg-[#09090B]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Live CMC Ingestion',
                body: 'Backend gateway fetches, validates, and caches CoinMarketCap Pro market metrics, rankings, and Fear & Greed sentiment.',
              },
              {
                step: '02',
                title: 'ML & AI Signal Engine',
                body: 'Isolation Forest flags cross-sectional outliers with z-score explanations while Gemini synthesizes strictly grounded research.',
              },
              {
                step: '03',
                title: 'Practice & Prove Edge',
                body: 'Simulate trades on live prices, track holdings, audit your journal, and benchmark discipline against 2,000 random runs.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#2A2418] bg-[#121216] p-5 space-y-2"
              >
                <span className="font-financial text-xs font-bold text-[#FBBF24]">
                  STEP {item.step}
                </span>
                <h3 className="font-heading text-base font-bold text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-zinc-400">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#2A2418] bg-[#0A0A0D] px-4 py-8 text-xs text-zinc-500 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong className="text-zinc-300">CoinPulse AI</strong> — Independent hackathon project
            for DoraHacks Build with CMC. Not financial advice.
          </p>
          <div className="flex items-center gap-5">
            <Link to="/hub" className="hover:text-[#FBBF24]">
              Command Hub
            </Link>
            <Link to="/methodology" className="hover:text-[#FBBF24]">
              Methodology
            </Link>
            <a
              href="https://github.com/vipinpra09/CoinPulse-AI"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FBBF24]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
