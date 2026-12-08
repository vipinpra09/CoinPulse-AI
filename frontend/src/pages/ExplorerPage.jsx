import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, Star, X } from 'lucide-react';
import {
  EmptyState,
  ErrorBanner,
  FreshnessBadge,
  TableSkeleton,
} from '../components/UiStates';
import { useTrading } from '../context/TradingContext';
import { useWatchlist } from '../context/WatchlistContext';
import { fetchMarketListings } from '../services/api';
import {
  extractErrorMessage,
  formatCompactUsd,
  formatPercent,
  formatRatioPercent,
  formatUsd,
} from '../utils/format';

const MCAP_FILTERS = [
  { id: 'all', label: 'All Market Caps', min: undefined, max: undefined },
  { id: 'large', label: 'Large Cap (>$10B)', min: 1e10, max: undefined },
  { id: 'mid', label: 'Mid Cap ($1B–$10B)', min: 1e9, max: 1e10 },
  { id: 'small', label: 'Small Cap (<$1B)', min: undefined, max: 1e9 },
];

const MOVE_FILTERS = [
  { id: 'all', label: 'All 24h Moves', min: undefined, max: undefined },
  { id: 'gainers', label: 'Gainers (>0%)', min: 0, max: undefined },
  { id: 'strong-up', label: 'Strong Gainers (>5%)', min: 5, max: undefined },
  { id: 'losers', label: 'Losers (<0%)', min: undefined, max: 0 },
  { id: 'strong-down', label: 'Strong Losers (<-5%)', min: undefined, max: -5 },
];

export function ExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const navigate = useNavigate();

  const [search, setSearch] = useState(initialSearch);
  const [sortBy, setSortBy] = useState('rank');
  const [sortDir, setSortDir] = useState('asc');
  const [mcapFilter, setMcapFilter] = useState('all');
  const [moveFilter, setMoveFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [tradeAsset, setTradeAsset] = useState(null);
  const [tradeSide, setTradeSide] = useState('LONG');
  const [tradeLeverage, setTradeLeverage] = useState(2);
  const [tradeSize, setTradeSize] = useState(2500);
  const [tradeStrategy, setTradeStrategy] = useState('Breakout Momentum');

  const { hasSymbol, toggleSymbol } = useWatchlist();
  const { openPosition, balance } = useTrading();

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== search) {
      setSearch(urlSearch);
      setPage(1);
    }
  }, [searchParams]);

  const selectedMcap = MCAP_FILTERS.find((f) => f.id === mcapFilter) || MCAP_FILTERS[0];
  const selectedMove = MOVE_FILTERS.find((f) => f.id === moveFilter) || MOVE_FILTERS[0];

  const listingsQuery = useQuery({
    queryKey: ['market-listings', search, sortBy, sortDir, mcapFilter, moveFilter, page],
    queryFn: () =>
      fetchMarketListings({
        search: search || undefined,
        sortBy,
        sortDir,
        minMarketCap: selectedMcap.min,
        maxMarketCap: selectedMcap.max,
        minChange24h: selectedMove.min,
        maxChange24h: selectedMove.max,
        page,
        limit: 25,
      }),
    staleTime: 60_000,
  });

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir(column === 'rank' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleOpenTrade = (e) => {
    e.preventDefault();
    if (!tradeAsset || tradeSize <= 0 || tradeSize > balance) return;
    openPosition({
      symbol: tradeAsset.symbol,
      name: tradeAsset.name,
      side: tradeSide,
      leverage: tradeSide === 'SPOT' ? 1 : tradeLeverage,
      sizeUsd: tradeSize,
      price: tradeAsset.price,
      strategy: tradeStrategy,
    });
    setTradeAsset(null);
    navigate('/portfolio');
  };

  const items = listingsQuery.data?.data?.items ?? [];
  const pagination = listingsQuery.data?.data?.pagination;
  const meta = listingsQuery.data?.meta;

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="inline h-3.5 w-3.5 ml-1" />
    ) : (
      <ArrowDown className="inline h-3.5 w-3.5 ml-1" />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            Markets &amp; Practice Trading
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Live CoinMarketCap listings. Inspect any asset or open a practice Long, Short, or Spot position.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              setPage(1);
              if (val) setSearchParams({ search: val });
              else setSearchParams({});
            }}
            placeholder="Filter by name or symbol..."
            className="w-full rounded-lg border border-[#27272A] bg-[#18181B] py-2 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
          />
        </div>

        <select
          value={mcapFilter}
          onChange={(e) => {
            setMcapFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
        >
          {MCAP_FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          value={moveFilter}
          onChange={(e) => {
            setMoveFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
        >
          {MOVE_FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [col, dir] = e.target.value.split(':');
            setSortBy(col);
            setSortDir(dir);
            setPage(1);
          }}
          className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
        >
          <option value="rank:asc">Sort: CMC Rank (1–100)</option>
          <option value="marketCap:desc">Sort: Market Cap (High–Low)</option>
          <option value="price:desc">Sort: Price (High–Low)</option>
          <option value="volume24h:desc">Sort: 24h Volume (High–Low)</option>
          <option value="percentChange24h:desc">Sort: 24h % (Gainers First)</option>
          <option value="percentChange24h:asc">Sort: 24h % (Losers First)</option>
        </select>
      </div>

      {listingsQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(listingsQuery.error)}
          onRetry={() => listingsQuery.refetch()}
        />
      )}

      {listingsQuery.isLoading ? (
        <TableSkeleton rows={10} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching cryptocurrencies"
          description="Try clearing your search query or adjusting the market cap / movement filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setMcapFilter('all');
                setMoveFilter('all');
                setSearchParams({});
              }}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B]"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#27272A] bg-[#18181B] text-xs font-semibold uppercase text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3 w-10"></th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-white"
                    onClick={() => handleSort('rank')}
                  >
                    # <SortIcon col="rank" />
                  </th>
                  <th className="px-4 py-3">Asset</th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-white"
                    onClick={() => handleSort('price')}
                  >
                    Price <SortIcon col="price" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-white"
                    onClick={() => handleSort('percentChange24h')}
                  >
                    24h % <SortIcon col="percentChange24h" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-white"
                    onClick={() => handleSort('marketCap')}
                  >
                    Market Cap <SortIcon col="marketCap" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-white"
                    onClick={() => handleSort('volumeToMarketCapRatio')}
                  >
                    Vol/MCap <SortIcon col="volumeToMarketCapRatio" />
                  </th>
                  <th className="px-4 py-3 text-right">Practice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {items.map((a) => {
                  const saved = hasSymbol(a.symbol);
                  return (
                    <tr key={a.id} className="hover:bg-[#16161A]">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSymbol(a.symbol)}
                          aria-label={saved ? `Remove ${a.symbol}` : `Save ${a.symbol}`}
                          className="text-zinc-500 hover:text-amber-400"
                        >
                          <Star
                            className={`h-4 w-4 ${saved ? 'fill-amber-400 text-amber-400' : ''}`}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3 font-financial text-xs text-[#A1A1AA]">
                        {a.rank ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/asset/${a.symbol}`}
                          className="font-semibold text-white hover:text-blue-400"
                        >
                          {a.name}{' '}
                          <span className="ml-1 font-normal text-[#A1A1AA]">{a.symbol}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-white">
                        {formatUsd(a.price)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-financial font-semibold ${
                          (a.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatPercent(a.percentChange24h)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-zinc-300">
                        {formatCompactUsd(a.marketCap)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-[#A1A1AA]">
                        {formatRatioPercent(a.volumeToMarketCapRatio)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setTradeAsset(a)}
                          className="rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800"
                        >
                          Trade
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && (
            <div className="flex items-center justify-between border-t border-[#27272A] bg-[#18181B] px-4 py-3 text-xs text-[#A1A1AA]">
              <span>
                Page <strong className="text-white">{pagination.page}</strong> of{' '}
                <strong className="text-white">{pagination.totalPages}</strong> (
                {pagination.totalItems} assets)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#111114] px-2.5 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#111114] px-2.5 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Practice Trade Modal */}
      {tradeAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleOpenTrade}
            className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111114] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-white">
                Practice Trade — {tradeAsset.name} ({tradeAsset.symbol})
              </h2>
              <button
                type="button"
                onClick={() => setTradeAsset(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs">
              <span className="text-[#A1A1AA]">Live CMC Price</span>
              <span className="font-financial font-bold text-white">
                {formatUsd(tradeAsset.price)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['LONG', 'SHORT', 'SPOT'].map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setTradeSide(side)}
                  className={`rounded-lg py-2 text-xs font-bold ${
                    tradeSide === side
                      ? side === 'SHORT'
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-600 text-white'
                      : 'border border-[#27272A] bg-[#18181B] text-[#A1A1AA]'
                  }`}
                >
                  {side}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A1A1AA]">Size (USD)</label>
                <input
                  type="number"
                  min="50"
                  max={balance}
                  value={tradeSize}
                  onChange={(e) => setTradeSize(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-financial text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA]">Leverage</label>
                <select
                  disabled={tradeSide === 'SPOT'}
                  value={tradeSide === 'SPOT' ? 1 : tradeLeverage}
                  onChange={(e) => setTradeLeverage(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-financial text-sm text-white disabled:opacity-50"
                >
                  {[1, 2, 3, 5].map((lev) => (
                    <option key={lev} value={lev}>
                      {lev}x
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A1A1AA]">Strategy Tag</label>
              <input
                type="text"
                value={tradeStrategy}
                onChange={(e) => setTradeStrategy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
              />
            </div>

            {/* Pre-Trade Risk & Liquidation Preview */}
            <div className="rounded-lg border border-[#1E293B] bg-[#0B1220] p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Effective Exposure</span>
                <span className="font-financial font-semibold text-white">
                  {formatUsd(tradeSize * (tradeSide === 'SPOT' ? 1 : tradeLeverage))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Suggested 2% Stop-Loss</span>
                <span className="font-financial text-amber-400">
                  {formatUsd(
                    tradeSide === 'SHORT' ? tradeAsset.price * 1.02 : tradeAsset.price * 0.98
                  )}
                </span>
              </div>
              {tradeSide !== 'SPOT' && tradeLeverage > 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Est. Liquidation Price</span>
                  <span className="font-financial text-red-400">
                    {formatUsd(
                      tradeSide === 'SHORT'
                        ? tradeAsset.price * (1 + 0.9 / tradeLeverage)
                        : tradeAsset.price * (1 - 0.9 / tradeLeverage)
                    )}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] py-2.5 text-xs font-bold text-[#09090B] hover:brightness-110"
            >
              Open Practice {tradeSide} Position
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
