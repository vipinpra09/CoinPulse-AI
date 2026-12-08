import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'coinpulse:paperedge:v1';

const INITIAL_STATE = {
  tourDone: [],
  balance: 100000,
  positions: [
    {
      id: 'pos-eth-1',
      symbol: 'ETH',
      name: 'Ethereum',
      side: 'LONG',
      leverage: 3,
      sizeUsd: 6000,
      entryPrice: 1410,
      openedAt: '2026-12-06T10:15:00Z',
      strategy: 'Breakout Momentum',
    },
    {
      id: 'pos-btc-1',
      symbol: 'BTC',
      name: 'Bitcoin',
      side: 'SPOT',
      leverage: 1,
      sizeUsd: 12000,
      entryPrice: 46200,
      openedAt: '2026-12-05T14:30:00Z',
      strategy: '50-Day Trend',
    },
    {
      id: 'pos-sol-1',
      symbol: 'SOL',
      name: 'Solana',
      side: 'SHORT',
      leverage: 2,
      sizeUsd: 3500,
      entryPrice: 92.4,
      openedAt: '2026-12-07T09:00:00Z',
      strategy: 'Mean Reversion',
    },
  ],
  holdings: [
    {
      id: 'hold-btc-1',
      symbol: 'BTC',
      name: 'Bitcoin',
      quantity: 0.25,
      buyPrice: 42500,
      buyDate: '2026-10-15',
    },
    {
      id: 'hold-eth-1',
      symbol: 'ETH',
      name: 'Ethereum',
      quantity: 2.5,
      buyPrice: 1580,
      buyDate: '2026-11-02',
    },
  ],
  journal: [
    {
      id: 'j-1',
      trader: 'Steady',
      symbol: 'BTC',
      side: 'LONG',
      entryPrice: 44100,
      exitPrice: 46550,
      sizeUsd: 5000,
      pnlUsd: 277.78,
      pnlPct: 5.56,
      strategy: '50-Day Trend',
      discipline: 'Followed Plan',
      closedAt: '2026-12-04T18:20:00Z',
    },
    {
      id: 'j-2',
      trader: 'Chaser',
      symbol: 'SOL',
      side: 'LONG',
      entryPrice: 98.2,
      exitPrice: 91.4,
      sizeUsd: 6000,
      pnlUsd: -415.48,
      pnlPct: -6.92,
      strategy: 'FOMO Chase',
      discipline: 'Broke Rules',
      closedAt: '2026-12-05T03:45:00Z',
    },
    {
      id: 'j-3',
      trader: 'Steady',
      symbol: 'ETH',
      side: 'LONG',
      entryPrice: 1380,
      exitPrice: 1435,
      sizeUsd: 4000,
      pnlUsd: 159.42,
      pnlPct: 3.99,
      strategy: 'Support Bounce',
      discipline: 'Followed Plan',
      closedAt: '2026-12-06T12:10:00Z',
    },
    {
      id: 'j-4',
      trader: 'Chaser',
      symbol: 'DOGE',
      side: 'LONG',
      entryPrice: 0.148,
      exitPrice: 0.132,
      sizeUsd: 4500,
      pnlUsd: -486.49,
      pnlPct: -10.81,
      strategy: 'Late Breakout',
      discipline: 'Overleveraged',
      closedAt: '2026-12-07T01:15:00Z',
    },
    {
      id: 'j-5',
      trader: 'Steady',
      symbol: 'AVAX',
      side: 'SHORT',
      entryPrice: 18.9,
      exitPrice: 17.6,
      sizeUsd: 3000,
      pnlUsd: 206.35,
      pnlPct: 6.88,
      strategy: 'Resistance Rejection',
      discipline: 'Followed Plan',
      closedAt: '2026-12-07T16:40:00Z',
    },
  ],
  bots: [
    {
      id: 'bot-btc-trend',
      name: 'BTC 50-Day Trend Bot',
      symbol: 'BTC',
      strategy: '50-Day Moving Trend',
      allocationUsd: 10000,
      status: 'running',
      tradesExecuted: 6,
      simulatedPnlUsd: 482.5,
      lastAction: 'Holding long spot position on live CMC price feed',
    },
    {
      id: 'bot-eth-momentum',
      name: 'ETH Volatility Breakout Bot',
      symbol: 'ETH',
      strategy: 'Volume-Confirmed Momentum',
      allocationUsd: 5000,
      status: 'paused',
      tradesExecuted: 3,
      simulatedPnlUsd: 145.2,
      lastAction: 'Waiting for 24h volume spike > 1.5x peer average',
    },
  ],
};

const TradingContext = createContext(null);

export function TradingProvider({ children }) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return INITIAL_STATE;
      const parsed = JSON.parse(raw);
      return { ...INITIAL_STATE, ...parsed };
    } catch {
      return INITIAL_STATE;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const markTourStep = useCallback((stepId) => {
    setState((prev) => {
      if (prev.tourDone.includes(stepId)) return prev;
      return { ...prev, tourDone: [...prev.tourDone, stepId] };
    });
  }, []);

  const openPosition = useCallback(({ symbol, name, side, leverage, sizeUsd, price, strategy }) => {
    const newPos = {
      id: `pos-${Date.now()}`,
      symbol: symbol.toUpperCase(),
      name: name || symbol.toUpperCase(),
      side,
      leverage: side === 'SPOT' ? 1 : Number(leverage) || 1,
      sizeUsd: Number(sizeUsd),
      entryPrice: Number(price),
      openedAt: new Date().toISOString(),
      strategy: strategy || 'Manual Practice',
    };
    setState((prev) => ({
      ...prev,
      balance: Math.max(0, prev.balance - newPos.sizeUsd),
      positions: [newPos, ...prev.positions],
      tourDone: prev.tourDone.includes(5) ? prev.tourDone : [...prev.tourDone, 5],
    }));
  }, []);

  const closePosition = useCallback((posId, exitPrice) => {
    setState((prev) => {
      const pos = prev.positions.find((p) => p.id === posId);
      if (!pos) return prev;

      const rawPct =
        pos.side === 'SHORT'
          ? (pos.entryPrice - exitPrice) / pos.entryPrice
          : (exitPrice - pos.entryPrice) / pos.entryPrice;
      const pnlPct = rawPct * pos.leverage * 100;
      const pnlUsd = pos.sizeUsd * rawPct * pos.leverage;

      const journalEntry = {
        id: `j-${Date.now()}`,
        trader: 'You',
        symbol: pos.symbol,
        side: pos.side,
        entryPrice: pos.entryPrice,
        exitPrice,
        sizeUsd: pos.sizeUsd,
        pnlUsd: Number(pnlUsd.toFixed(2)),
        pnlPct: Number(pnlPct.toFixed(2)),
        strategy: pos.strategy,
        discipline: 'Followed Plan',
        closedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        balance: Number((prev.balance + pos.sizeUsd + pnlUsd).toFixed(2)),
        positions: prev.positions.filter((p) => p.id !== posId),
        journal: [journalEntry, ...prev.journal],
      };
    });
  }, []);

  const addHolding = useCallback(({ symbol, name, quantity, buyPrice, buyDate }) => {
    const item = {
      id: `hold-${Date.now()}`,
      symbol: symbol.toUpperCase(),
      name: name || symbol.toUpperCase(),
      quantity: Number(quantity),
      buyPrice: Number(buyPrice),
      buyDate: buyDate || new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      holdings: [item, ...prev.holdings],
      tourDone: prev.tourDone.includes(7) ? prev.tourDone : [...prev.tourDone, 7],
    }));
  }, []);

  const removeHolding = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      holdings: prev.holdings.filter((h) => h.id !== id),
    }));
  }, []);

  const toggleBot = useCallback((botId) => {
    setState((prev) => ({
      ...prev,
      bots: prev.bots.map((b) =>
        b.id === botId
          ? { ...b, status: b.status === 'running' ? 'paused' : 'running' }
          : b
      ),
      tourDone: prev.tourDone.includes(9) ? prev.tourDone : [...prev.tourDone, 9],
    }));
  }, []);

  const resetDemo = useCallback(() => {
    setState(INITIAL_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATE));
    } catch {
      // ignore
    }
  }, []);

  return (
    <TradingContext.Provider
      value={{
        ...state,
        markTourStep,
        openPosition,
        closePosition,
        addHolding,
        removeHolding,
        toggleBot,
        resetDemo,
      }}
    >
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error('useTrading must be used inside TradingProvider');
  return ctx;
}
