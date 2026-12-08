import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Star, Trash2 } from 'lucide-react';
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

export function WatchlistPage() {
  const { symbols, addSymbol, removeSymbol } = useWatchlist();
  const [inputSymbol, setInputSymbol] = useState('');

  const listingsQuery = useQuery({
    queryKey: ['market-listings-all'],
    queryFn: () => fetchMarketListings({ limit: 100, sortBy: 'rank', sortDir: 'asc' }),
    staleTime: 60_000,
  });

  const allAssets = listingsQuery.data?.data?.items ?? [];
  const meta = listingsQuery.data?.meta;

  const assetMap = new Map(allAssets.map((a) => [a.symbol.toUpperCase(), a]));
  const watchedRows = symbols.map((sym) => ({
    symbol: sym,
    asset: assetMap.get(sym.toUpperCase()) ?? null,
  }));

  const handleAdd = (e) => {
    e.preventDefault();
    const cleaned = inputSymbol.trim().toUpperCase();
    if (!cleaned) return;
    addSymbol(cleaned);
    setInputSymbol('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">Personal Watchlist</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Track your selected cryptocurrencies with live CoinMarketCap metrics. Stored locally — no login required.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={inputSymbol}
          onChange={(e) => setInputSymbol(e.target.value)}
          placeholder="Add symbol (e.g. BTC, ETH, SOL, LINK)..."
          className="flex-1 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white placeholder:text-zinc-500"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
        >
          <Plus className="h-4 w-4" />
          Add Asset
        </button>
      </form>

      {listingsQuery.isError && (
        <ErrorBanner
          message={extractErrorMessage(listingsQuery.error)}
          onRetry={() => listingsQuery.refetch()}
        />
      )}

      {listingsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : watchedRows.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          description="Add a cryptocurrency symbol above or star any asset from Markets."
          action={
            <Link
              to="/explorer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B]"
            >
              <Star className="h-3.5 w-3.5" />
              Browse Markets
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs font-semibold uppercase text-[#A1A1AA]">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">24h %</th>
                  <th className="px-5 py-3 text-right">7d %</th>
                  <th className="px-5 py-3 text-right">Market Cap</th>
                  <th className="px-5 py-3 text-right">24h Volume</th>
                  <th className="px-5 py-3 text-right">Vol / MCap</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {watchedRows.map(({ symbol, asset }) => (
                  <tr key={symbol} className="hover:bg-[#16161A]">
                    <td className="px-5 py-3">
                      {asset ? (
                        <Link
                          to={`/asset/${asset.symbol}`}
                          className="font-semibold text-white hover:text-blue-400"
                        >
                          {asset.name}{' '}
                          <span className="font-normal text-[#A1A1AA]">({asset.symbol})</span>
                        </Link>
                      ) : (
                        <div>
                          <span className="font-semibold text-white">{symbol}</span>
                          <span className="ml-2 text-xs text-amber-400">
                            Not in top 100 CMC listings
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-white">
                      {asset ? formatUsd(asset.price) : '—'}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-financial font-semibold ${
                        (asset?.percentChange24h ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {asset ? formatPercent(asset.percentChange24h) : '—'}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-financial ${
                        (asset?.percentChange7d ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {asset ? formatPercent(asset.percentChange7d) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-zinc-300">
                      {asset ? formatCompactUsd(asset.marketCap) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-zinc-300">
                      {asset ? formatCompactUsd(asset.volume24h) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-financial text-[#A1A1AA]">
                      {asset ? formatRatioPercent(asset.volumeToMarketCapRatio) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeSymbol(symbol)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-400 hover:bg-red-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
