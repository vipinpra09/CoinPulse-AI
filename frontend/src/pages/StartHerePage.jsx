import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  FlaskConical,
  GitCompare,
  Play,
  Scale,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useTrading } from '../context/TradingContext';

const TOUR_STEPS = [
  {
    id: 1,
    title: "Check a trader's edge",
    description: '48 trades by the Chaser tested against 2,000 random traders.',
    to: '/edge-check',
    icon: Scale,
    tag: 'Edge',
  },
  {
    id: 2,
    title: 'Compare a second trader',
    description: 'Same coins, disciplined rules — see how Steady’s percentile changes.',
    to: '/edge-check?trader=Steady',
    icon: Users,
    tag: 'Edge',
  },
  {
    id: 3,
    title: 'Read the trading journal',
    description: 'Filter closed trades by trader, coin, or outcome.',
    to: '/journal',
    icon: BookOpen,
    tag: 'Journal',
  },
  {
    id: 4,
    title: 'Find what wins & loses',
    description: 'PnL split by discipline, strategy, and asset.',
    to: '/analytics',
    icon: BarChart3,
    tag: 'Journal',
  },
  {
    id: 5,
    title: 'Make a practice trade',
    description: 'Open Long, Short, or Spot with risk preview on live CMC prices.',
    to: '/explorer',
    icon: TrendingUp,
    tag: 'Practice',
  },
  {
    id: 6,
    title: 'Open your portfolio',
    description: 'Live PnL on ETH long, BTC spot, and SOL short positions.',
    to: '/portfolio',
    icon: Wallet,
    tag: 'Practice',
  },
  {
    id: 7,
    title: 'Track real holdings',
    description: 'Log actual buys with date and price, valued at live CMC rates.',
    to: '/portfolio?tab=holdings',
    icon: Wallet,
    tag: 'Practice',
  },
  {
    id: 8,
    title: 'Ask the AI backtester',
    description: 'Evaluate multi-horizon strategy conditions with PulseAI.',
    to: '/backtest',
    icon: FlaskConical,
    tag: 'AI',
  },
  {
    id: 9,
    title: 'Run a strategy bot',
    description: 'Start or pause demo bots on BTC 50-day trend and ETH momentum.',
    to: '/strategies',
    icon: Play,
    tag: 'Automation',
  },
  {
    id: 10,
    title: 'Run PulseDetect ML',
    description: 'Scikit-learn Isolation Forest outlier scan on top 100 assets.',
    to: '/anomalies',
    icon: Activity,
    tag: 'ML',
  },
  {
    id: 11,
    title: 'Watch strategy alerts',
    description: 'Active strategy signals and ML statistical outlier alerts.',
    to: '/alerts',
    icon: Bell,
    tag: 'Signals',
  },
  {
    id: 12,
    title: 'Inspect CMC API calls',
    description: 'Live request log with latency, status, and credit counts.',
    to: '/cmc-data',
    icon: Database,
    tag: 'Data',
  },
];

export function StartHerePage() {
  const { tourDone, markTourStep } = useTrading();

  return (
    <div className="space-y-8">
      {/* Golden Command Hero */}
      <div className="rounded-2xl border border-[#2A2418] bg-gradient-to-br from-[#16140E] via-[#121216] to-[#1A160D] p-6 sm:p-8 shadow-lg shadow-black/40">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-center">
          <div className="lg:col-span-2 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/50 bg-amber-950/40 px-3 py-1 text-xs font-semibold text-[#FBBF24]">
              <Sparkles className="h-3.5 w-3.5" />
              CoinPulse Command Hub · Read the Market. Understand the Signal.
            </span>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Market Intelligence Meets Practice Trading.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              Combine live CoinMarketCap Pro data, Scikit-learn anomaly detection, grounded Gemini
              research, and a risk-free trading journal — all before risking real capital.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-4 py-2.5 text-xs font-bold text-[#09090B] hover:brightness-110"
              >
                Open Market Pulse
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/compare"
                className="inline-flex items-center gap-2 rounded-lg border border-[#2A2418] bg-[#121216] px-4 py-2.5 text-xs font-bold text-white hover:border-[#FBBF24]"
              >
                <GitCompare className="h-3.5 w-3.5 text-[#FBBF24]" />
                Compare Assets
              </Link>
              <Link
                to="/anomalies"
                className="inline-flex items-center gap-2 rounded-lg border border-[#2A2418] bg-[#121216] px-4 py-2.5 text-xs font-bold text-white hover:border-[#D4AF37]"
              >
                <Activity className="h-3.5 w-3.5 text-[#D4AF37]" />
                PulseDetect ML
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/ai"
              className="rounded-xl border border-[#2A2418] bg-[#121216]/90 p-4 hover:border-[#FBBF24] transition-colors"
            >
              <Bot className="h-5 w-5 text-[#FBBF24]" />
              <p className="mt-2 font-heading text-sm font-bold text-white">PulseAI</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">Grounded research</p>
            </Link>
            <Link
              to="/edge-check"
              className="rounded-xl border border-[#2A2418] bg-[#121216]/90 p-4 hover:border-[#D4AF37] transition-colors"
            >
              <Scale className="h-5 w-5 text-[#D4AF37]" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Edge Check</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">2,000-run test</p>
            </Link>
            <Link
              to="/explorer"
              className="rounded-xl border border-[#2A2418] bg-[#121216]/90 p-4 hover:border-emerald-500 transition-colors"
            >
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Practice Trade</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">Risk-free execution</p>
            </Link>
            <Link
              to="/portfolio"
              className="rounded-xl border border-[#2A2418] bg-[#121216]/90 p-4 hover:border-[#F59E0B] transition-colors"
            >
              <Wallet className="h-5 w-5 text-[#F59E0B]" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Portfolio</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">Live PnL &amp; holdings</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive 3-Column Feature Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
          <span>
            Interactive Platform Tour ·{' '}
            <strong className="text-[#FBBF24]">{tourDone.length}</strong> of 12 explored
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {TOUR_STEPS.map((step) => {
            const Icon = step.icon;
            const done = tourDone.includes(step.id);
            return (
              <Link
                key={step.id}
                to={step.to}
                onClick={() => markTourStep(step.id)}
                className="group flex flex-col justify-between rounded-xl border border-[#2A2418] bg-[#121216] p-4 transition-all hover:border-[#D4AF37] hover:bg-[#171612]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#1B1810] border border-[#2A2418] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FBBF24]">
                      {step.tag}
                    </span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Icon className="h-4 w-4 text-zinc-400 group-hover:text-[#FBBF24]" />
                    )}
                  </div>
                  <p className="mt-3 font-heading text-sm font-bold text-white">
                    {step.id}. {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {step.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37] group-hover:text-[#FBBF24]">
                  <span>Open module</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
