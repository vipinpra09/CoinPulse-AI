import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, Star } from 'lucide-react';
import {
  EmptyState,
  ErrorBanner,
  FreshnessBadge,
  TableSkeleton,
} from '../components/UiStates';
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

  const [search, setSearch] = useState(initialSearch);
  const [sortBy, setSortBy] = useState('rank');
  const [sortDir, setSortDir] = useState('asc');
  const [mcapFilter, setMcapFilter] = useState('all');
  const [moveFilter, setMoveFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { hasSymbol, toggleSymbol } = useWatchlist();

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
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">Market Explorer</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Search, filter, and sort top cryptocurrencies by price, market cap, volume, and 24h momentum.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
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
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={mcapFilter}
          onChange={(e) => {
            setMcapFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          aria-label="Filter by market capitalization"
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
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          aria-label="Filter by 24h percentage movement"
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
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          aria-label="Sort cryptocurrencies"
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
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 w-10"></th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('rank')}
                  >
                    # <SortIcon col="rank" />
                  </th>
                  <th className="px-4 py-3">Asset</th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('price')}
                  >
                    Price <SortIcon col="price" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('percentChange24h')}
                  >
                    24h % <SortIcon col="percentChange24h" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('percentChange7d')}
                  >
                    7d % <SortIcon col="percentChange7d" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('marketCap')}
                  >
                    Market Cap <SortIcon col="marketCap" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('volume24h')}
                  >
                    24h Volume <SortIcon col="volume24h" />
                  </th>
                  <th
                    className="px-4 py-3 text-right cursor-pointer hover:text-[#0F172A]"
                    onClick={() => handleSort('volumeToMarketCapRatio')}
                  >
                    Vol/MCap <SortIcon col="volumeToMarketCapRatio" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((a) => {
                  const saved = hasSymbol(a.symbol);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSymbol(a.symbol)}
                          aria-label={saved ? `Remove ${a.symbol} from watchlist` : `Add ${a.symbol} to watchlist`}
                          className="text-slate-400 hover:text-amber-500"
                        >
                          <Star
                            className={`h-4 w-4 ${saved ? 'fill-amber-400 text-amber-400' : ''}`}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3 font-financial text-xs text-[#64748B]">
                        {a.rank ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/asset/${a.symbol}`}
                          className="font-semibold text-[#0F172A] hover:text-[#2563EB]"
                        >
                          {a.name}{' '}
                          <span className="ml-1 font-normal text-[#64748B]">{a.symbol}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right font-financial">{formatUsd(a.price)}</td>
                      <td
                        className={`px-4 py-3 text-right font-financial font-semibold ${
                          (a.percentChange24h ?? 0) >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {formatPercent(a.percentChange24h)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-financial ${
                          (a.percentChange7d ?? 0) >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {formatPercent(a.percentChange7d)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial">
                        {formatCompactUsd(a.marketCap)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial">
                        {formatCompactUsd(a.volume24h)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-[#64748B]">
                        {formatRatioPercent(a.volumeToMarketCapRatio)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
              <span>
                Showing page <strong className="text-[#0F172A]">{pagination.page}</strong> of{' '}
                <strong className="text-[#0F172A]">{pagination.totalPages}</strong> (
                {pagination.totalItems} assets)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
