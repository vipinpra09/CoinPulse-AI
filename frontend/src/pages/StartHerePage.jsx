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
  Play,
  Scale,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useTrading } from '../context/TradingContext';

const TOUR_STEPS = [
  {
    id: 1,
    title: "Check a trader's edge",
    description: '48 trades by the Chaser, tested against 2,000 random traders on real CMC prices.',
    to: '/edge-check',
    icon: Scale,
  },
  {
    id: 2,
    title: 'Compare a second trader',
    description: "Same coins, different habits. See how the Steady trader's verdict differs.",
    to: '/edge-check?trader=Steady',
    icon: Users,
  },
  {
    id: 3,
    title: 'Read the trading journal',
    description: 'Every demo trade, with entry, exit and profit. Filter by trader, coin or result.',
    to: '/journal',
    icon: BookOpen,
  },
  {
    id: 4,
    title: 'Find what wins and what loses',
    description: 'Analytics splits the trades by discipline, strategy, time and coin.',
    to: '/analytics',
    icon: BarChart3,
  },
  {
    id: 5,
    title: 'Make a practice trade',
    description: 'Open ETH, go long with leverage, then close it. Real CMC prices, practice money.',
    to: '/explorer',
    icon: TrendingUp,
  },
  {
    id: 6,
    title: 'Open your portfolio',
    description: 'Three demo positions are already open: ETH long, BTC spot and a SOL short.',
    to: '/portfolio',
    icon: Wallet,
  },
  {
    id: 7,
    title: 'Track your real holdings',
    description: 'A second kind of portfolio: buys with their date and price, valued at live CMC prices.',
    to: '/portfolio?tab=holdings',
    icon: Wallet,
  },
  {
    id: 8,
    title: 'Ask the AI backtester',
    description: 'Test a strategy on live CMC multi-horizon data or ask PulseAI grounded questions.',
    to: '/backtest',
    icon: FlaskConical,
  },
  {
    id: 9,
    title: 'Let a bot trade a strategy',
    description: 'A demo bot already runs the 50-day trend on BTC with practice money. See what it did.',
    to: '/strategies',
    icon: Play,
  },
  {
    id: 10,
    title: 'Scan a real chart & anomalies',
    description: 'Run Scikit-learn Isolation Forest on live CMC assets and inspect statistical outliers.',
    to: '/anomalies',
    icon: Activity,
  },
  {
    id: 11,
    title: 'Watch a strategy, get alerts',
    description: 'Watched strategies and live PulseDetect signals raised on real CMC prices.',
    to: '/alerts',
    icon: Bell,
  },
  {
    id: 12,
    title: 'See every CMC call',
    description: 'Each CoinMarketCap request the app made, with credits, speed and a response sample.',
    to: '/cmc-data',
    icon: Database,
  },
];

export function StartHerePage() {
  const { tourDone, markTourStep } = useTrading();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Prove you have an edge before you risk real money.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
          Practice trading and a trading journal on live CoinMarketCap data. This is a demo with
          practice money, not financial advice.
        </p>
      </div>

      <div className="flex items-center justify-between text-xs font-medium text-[#A1A1AA]">
        <span>
          Demo tour · <strong className="text-white">{tourDone.length}</strong> of 12 done
        </span>
        <Link to="/dashboard" className="text-blue-400 hover:underline">
          Skip to Market Dashboard →
        </Link>
      </div>

      <div className="space-y-2.5">
        {TOUR_STEPS.map((step) => {
          const Icon = step.icon;
          const done = tourDone.includes(step.id);
          return (
            <Link
              key={step.id}
              to={step.to}
              onClick={() => markTourStep(step.id)}
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#27272A] bg-[#111114] px-5 py-4 transition-colors hover:border-zinc-500 hover:bg-[#16161A]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#27272A] bg-[#18181B] text-zinc-300 group-hover:text-white">
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-white">
                    {step.id}. {step.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A1A1AA]">{step.description}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
