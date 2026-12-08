import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'coinpulse:watchlist:v1';
const DEFAULT_SYMBOLS = ['BTC', 'ETH', 'SOL'];

const WatchlistContext = createContext(null);

export function WatchlistProvider({ children }) {
  const [symbols, setSymbols] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SYMBOLS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_SYMBOLS;
    } catch {
      return DEFAULT_SYMBOLS;
    }
  });

  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols));
    } catch {
      // Ignore storage quota errors
    }
  }, [symbols]);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }, []);

  const addSymbol = useCallback(
    (symbol) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => (prev.includes(upper) ? prev : [...prev, upper]));
      showToast(`Added ${upper} to Watchlist`);
    },
    [showToast]
  );

  const removeSymbol = useCallback(
    (symbol) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => prev.filter((s) => s !== upper));
      showToast(`Removed ${upper} from Watchlist`);
    },
    [showToast]
  );

  const toggleSymbol = useCallback(
    (symbol) => {
      const upper = symbol.toUpperCase();
      if (symbols.includes(upper)) {
        removeSymbol(upper);
      } else {
        addSymbol(upper);
      }
    },
    [symbols, addSymbol, removeSymbol]
  );

  const hasSymbol = useCallback(
    (symbol) => symbols.includes(String(symbol).toUpperCase()),
    [symbols]
  );

  return (
    <WatchlistContext.Provider
      value={{ symbols, addSymbol, removeSymbol, toggleSymbol, hasSymbol }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0B1220] px-4 py-2.5 text-sm font-medium text-white shadow-lg border border-slate-700"
        >
          {toast}
        </div>
      )}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) {
    throw new Error('useWatchlist must be used inside WatchlistProvider');
  }
  return ctx;
}
