import { getPrisma } from '../db/prisma.js';
import { logger } from '../utils/logger.js';

const fallbackWatchlist = new Set(['BTC', 'ETH', 'SOL']);

export async function getWatchlistSymbols() {
  const prisma = getPrisma();
  if (!prisma) {
    return Array.from(fallbackWatchlist);
  }

  try {
    const rows = await prisma.watchlistItem.findMany({
      orderBy: { createdAt: 'asc' },
    });
    if (rows.length === 0) {
      return Array.from(fallbackWatchlist);
    }
    return rows.map((r) => r.symbol);
  } catch (err) {
    logger.warn({ err: err.message }, 'Falling back to in-memory watchlist');
    return Array.from(fallbackWatchlist);
  }
}

export async function addWatchlistSymbol(symbol) {
  const upper = symbol.trim().toUpperCase();
  const prisma = getPrisma();
  if (!prisma) {
    fallbackWatchlist.add(upper);
    return Array.from(fallbackWatchlist);
  }

  await prisma.watchlistItem.upsert({
    where: { symbol: upper },
    create: { symbol: upper },
    update: {},
  });
  return getWatchlistSymbols();
}

export async function removeWatchlistSymbol(symbol) {
  const upper = symbol.trim().toUpperCase();
  const prisma = getPrisma();
  if (!prisma) {
    fallbackWatchlist.delete(upper);
    return Array.from(fallbackWatchlist);
  }

  await prisma.watchlistItem.deleteMany({
    where: { symbol: upper },
  });
  return getWatchlistSymbols();
}
