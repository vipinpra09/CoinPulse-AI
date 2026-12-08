import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2, XCircle } from 'lucide-react';
import { EmptyState, FreshnessBadge } from '../components/UiStates';
import { useTrading } from '../context/TradingContext';
import { fetchMarketListings } from '../services/api';
import { formatPercent, formatUsd } from '../utils/format';

export function PortfolioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'holdings' ? 'holdings' : 'practice');
  const { balance, positions, holdings, closePosition, addHolding, removeHolding, markTourStep } =
    useTrading();

  const [symbol, setSymbol] = useState('BTC');
  const [quantity, setQuantity] = useState('0.1');
  const [buyPrice, setBuyPrice] = useState('45000');
  const [buyDate, setBuyDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    markTourStep(tab === 'holdings' ? 7 : 6);
  }, [tab, markTourStep]);

  const listingsQuery = useQuery({
    queryKey: ['portfolio-live-prices'],
    queryFn: () => fetchMarketListings({ limit: 100 }),
    staleTime: 30_000,
  });

  const priceMap = new Map(
    (listingsQuery.data?.data?.items ?? []).map((a) => [a.symbol.toUpperCase(), a])
  );
  const meta = listingsQuery.data?.meta;

  const enrichedPositions = positions.map((pos) => {
    const live = priceMap.get(pos.symbol.toUpperCase());
    const currentPrice = live?.price ?? pos.entryPrice;
    const rawPct =
      pos.side === 'SHORT'
        ? (pos.entryPrice - currentPrice) / pos.entryPrice
        : (currentPrice - pos.entryPrice) / pos.entryPrice;
    const pnlPct = rawPct * pos.leverage * 100;
    const pnlUsd = pos.sizeUsd * rawPct * pos.leverage;
    return { ...pos, currentPrice, pnlPct, pnlUsd };
  });

  const totalUnrealized = enrichedPositions.reduce((acc, p) => acc + p.pnlUsd, 0);
  const totalMargin = enrichedPositions.reduce((acc, p) => acc + p.sizeUsd, 0);

  const handleAddHolding = (e) => {
    e.preventDefault();
    if (!symbol.trim() || Number(quantity) <= 0 || Number(buyPrice) <= 0) return;
    const live = priceMap.get(symbol.trim().toUpperCase());
    addHolding({
      symbol: symbol.trim().toUpperCase(),
      name: live?.name || symbol.trim().toUpperCase(),
      quantity: Number(quantity),
      buyPrice: Number(buyPrice),
      buyDate,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">Portfolio</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Manage open practice positions and track real holdings against live CoinMarketCap prices.
          </p>
        </div>
        {meta && <FreshnessBadge meta={meta} />}
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-[#27272A] bg-[#111114] p-1">
        <button
          type="button"
          onClick={() => {
            setTab('practice');
            setSearchParams({});
          }}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
            tab === 'practice' ? 'bg-white text-[#09090B]' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          Practice Positions ({positions.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('holdings');
            setSearchParams({ tab: 'holdings' });
          }}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
            tab === 'holdings' ? 'bg-white text-[#09090B]' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          Real Holdings ({holdings.length})
        </button>
      </div>

      {tab === 'practice' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
              <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Practice Cash</p>
              <p className="mt-2 font-financial text-2xl font-bold text-white">
                {formatUsd(balance)}
              </p>
            </div>
            <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
              <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Open Margin</p>
              <p className="mt-2 font-financial text-2xl font-bold text-white">
                {formatUsd(totalMargin)}
              </p>
            </div>
            <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5">
              <p className="text-xs font-semibold uppercase text-[#A1A1AA]">Unrealized PnL</p>
              <p
                className={`mt-2 font-financial text-2xl font-bold ${
                  totalUnrealized >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {totalUnrealized >= 0 ? '+' : ''}
                {formatUsd(totalUnrealized)}
              </p>
            </div>
          </div>

          {enrichedPositions.length === 0 ? (
            <EmptyState
              title="No open practice positions"
              description="Open a Long, Short, or Spot practice trade from Markets."
              action={
                <Link
                  to="/explorer"
                  className="inline-block rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B]"
                >
                  Open Markets
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111114]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#27272A] bg-[#18181B] text-xs uppercase text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3">Asset</th>
                    <th className="px-4 py-3">Side</th>
                    <th className="px-4 py-3 text-right">Size</th>
                    <th className="px-4 py-3 text-right">Entry</th>
                    <th className="px-4 py-3 text-right">Live Price</th>
                    <th className="px-4 py-3 text-right">Unrealized PnL</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {enrichedPositions.map((p) => (
                    <tr key={p.id} className="hover:bg-[#16161A]">
                      <td className="px-4 py-3 font-semibold text-white">
                        {p.symbol}{' '}
                        <span className="ml-1 text-xs font-normal text-[#A1A1AA]">
                          {p.leverage > 1 ? `${p.leverage}x` : '1x'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            p.side === 'SHORT'
                              ? 'bg-red-950 text-red-300'
                              : 'bg-emerald-950 text-emerald-300'
                          }`}
                        >
                          {p.side}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-financial">{formatUsd(p.sizeUsd)}</td>
                      <td className="px-4 py-3 text-right font-financial">
                        {formatUsd(p.entryPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-white">
                        {formatUsd(p.currentPrice)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-financial font-semibold ${
                          p.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {p.pnlUsd >= 0 ? '+' : ''}
                        {formatUsd(p.pnlUsd)} ({formatPercent(p.pnlPct)})
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => closePosition(p.id, p.currentPrice)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Close
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleAddHolding}
            className="grid grid-cols-1 gap-3 rounded-xl border border-[#27272A] bg-[#111114] p-4 sm:grid-cols-5"
          >
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="Symbol (BTC)"
              className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity"
              className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-financial text-sm text-white"
            />
            <input
              type="number"
              step="any"
              value={buyPrice}
              onChange={(e) => setBuyPrice(e.target.value)}
              placeholder="Buy Price ($)"
              className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-financial text-sm text-white"
            />
            <input
              type="date"
              value={buyDate}
              onChange={(e) => setBuyDate(e.target.value)}
              className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
            >
              <Plus className="h-4 w-4" />
              Add Buy
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-[#27272A] bg-[#111114]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#27272A] bg-[#18181B] text-xs uppercase text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Buy Price</th>
                  <th className="px-4 py-3 text-right">Live Value</th>
                  <th className="px-4 py-3 text-right">PnL</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]">
                {holdings.map((h) => {
                  const live = priceMap.get(h.symbol.toUpperCase());
                  const livePrice = live?.price ?? h.buyPrice;
                  const cost = h.quantity * h.buyPrice;
                  const value = h.quantity * livePrice;
                  const pnl = value - cost;
                  const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
                  return (
                    <tr key={h.id} className="hover:bg-[#16161A]">
                      <td className="px-4 py-3 font-semibold text-white">{h.symbol}</td>
                      <td className="px-4 py-3 text-xs text-[#A1A1AA]">{h.buyDate}</td>
                      <td className="px-4 py-3 text-right font-financial">{h.quantity}</td>
                      <td className="px-4 py-3 text-right font-financial">
                        {formatUsd(h.buyPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-financial text-white">
                        {formatUsd(value)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-financial font-semibold ${
                          pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}
                        {formatUsd(pnl)} ({formatPercent(pnlPct)})
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeHolding(h.id)}
                          className="text-red-400 hover:text-red-300"
                          aria-label={`Remove ${h.symbol}`}
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
