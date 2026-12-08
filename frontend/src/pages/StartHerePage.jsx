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
      {/* CoinPulse Command Hero */}
      <div className="rounded-2xl border border-[#1E293B] bg-gradient-to-br from-[#0F172A] via-[#0B1220] to-[#0E1E38] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-center">
          <div className="lg:col-span-2 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-800/60 bg-cyan-950/40 px-3 py-1 text-xs font-semibold text-[#06B6D4]">
              <Sparkles className="h-3.5 w-3.5" />
              CoinPulse Command Hub · Read the Market. Understand the Signal.
            </span>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Market Intelligence Meets Practice Trading.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Combine live CoinMarketCap Pro data, Scikit-learn anomaly detection, grounded Gemini
              research, and a risk-free trading journal — all before risking real capital.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-600"
              >
                Open Market Pulse
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/compare"
                className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:border-[#06B6D4]"
              >
                <GitCompare className="h-3.5 w-3.5 text-[#06B6D4]" />
                Compare Assets
              </Link>
              <Link
                to="/anomalies"
                className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#0F172A] px-4 py-2.5 text-xs font-bold text-white hover:border-[#2563EB]"
              >
                <Activity className="h-3.5 w-3.5 text-[#2563EB]" />
                PulseDetect ML
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/ai"
              className="rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-4 hover:border-[#06B6D4] transition-colors"
            >
              <Bot className="h-5 w-5 text-[#06B6D4]" />
              <p className="mt-2 font-heading text-sm font-bold text-white">PulseAI</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Grounded research</p>
            </Link>
            <Link
              to="/edge-check"
              className="rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-4 hover:border-[#2563EB] transition-colors"
            >
              <Scale className="h-5 w-5 text-[#2563EB]" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Edge Check</p>
              <p className="mt-0.5 text-[11px] text-slate-400">2,000-run test</p>
            </Link>
            <Link
              to="/explorer"
              className="rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-4 hover:border-emerald-500 transition-colors"
            >
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Practice Trade</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Risk-free execution</p>
            </Link>
            <Link
              to="/portfolio"
              className="rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-4 hover:border-amber-500 transition-colors"
            >
              <Wallet className="h-5 w-5 text-amber-400" />
              <p className="mt-2 font-heading text-sm font-bold text-white">Portfolio</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Live PnL &amp; holdings</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive 3-Column Feature Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>
            Interactive Platform Tour ·{' '}
            <strong className="text-[#06B6D4]">{tourDone.length}</strong> of 12 explored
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
                className="group flex flex-col justify-between rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 transition-all hover:border-[#2563EB] hover:bg-[#131C31]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#131C31] border border-[#1E293B] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#06B6D4]">
                      {step.tag}
                    </span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Icon className="h-4 w-4 text-slate-400 group-hover:text-[#2563EB]" />
                    )}
                  </div>
                  <p className="mt-3 font-heading text-sm font-bold text-white">
                    {step.id}. {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] group-hover:text-[#06B6D4]">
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
