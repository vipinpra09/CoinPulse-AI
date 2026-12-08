import { Router } from 'express';
import { cmcConfig } from '../config/cmc.js';
import { checkDatabaseHealth } from '../db/prisma.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { generateMarketResearch } from '../services/aiService.js';
import {
  getAssetBySymbol,
  getCmcCallLogs,
  getGlobalOverview,
  getListings,
  getMarketSentiment,
} from '../services/cmcService.js';
import { analyzeAnomalies, checkMlHealth } from '../services/mlService.js';
import {
  addWatchlistSymbol,
  getWatchlistSymbols,
  removeWatchlistSymbol,
} from '../services/watchlistService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import {
  aiResearchBodySchema,
  analyzeAnomaliesBodySchema,
  anomaliesQuerySchema,
  listingsQuerySchema,
  symbolParamSchema,
  watchlistAddBodySchema,
} from '../validators/requestSchemas.js';

export const apiRouter = Router();

apiRouter.get('/health', async (_req, res) => {
  const [mlHealth, dbHealth] = await Promise.all([
    checkMlHealth(),
    checkDatabaseHealth(),
  ]);
  return sendSuccess(res, {
    status: 'ok',
    service: 'coinpulse-backend',
    uptimeSeconds: Math.round(process.uptime()),
    cmcMode: cmcConfig.useKeyless ? 'keyless-public-api' : 'authenticated-pro-api',
    mlService: mlHealth,
    database: dbHealth,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

apiRouter.get('/cmc/logs', (_req, res) => {
  return sendSuccess(res, {
    mode: cmcConfig.useKeyless ? 'keyless-public-api' : 'authenticated-pro-api',
    logs: getCmcCallLogs(),
  });
});

apiRouter.get('/market/overview', async (_req, res, next) => {
  try {
    const [overviewResult, listingsResult, sentimentResult] = await Promise.all([
      getGlobalOverview(),
      getListings(100),
      getMarketSentiment().catch(() => null),
    ]);

    const assets = listingsResult.assets;
    const with24h = assets.filter((a) => typeof a.percentChange24h === 'number');
    const topGainers = [...with24h]
      .sort((a, b) => b.percentChange24h - a.percentChange24h)
      .slice(0, 5);
    const topLosers = [...with24h]
      .sort((a, b) => a.percentChange24h - b.percentChange24h)
      .slice(0, 5);
    const highestVolume = [...assets]
      .sort((a, b) => b.volume24h - a.volume24h)
      .slice(0, 8);

    return sendSuccess(
      res,
      {
        overview: overviewResult.overview,
        sentiment: sentimentResult?.sentiment ?? null,
        topGainers,
        topLosers,
        highestVolume,
      },
      {
        ...overviewResult.meta,
        sentimentAvailable: Boolean(sentimentResult),
      }
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/market/listings', async (req, res, next) => {
  try {
    const query = listingsQuerySchema.parse(req.query);
    const listingsResult = await getListings(100);
    let filtered = [...listingsResult.assets];

    if (query.search) {
      const q = query.search.toLowerCase();
      filtered = filtered.filter(
        (a) => a.name.toLowerCase().includes(q) || a.symbol.toLowerCase().includes(q)
      );
    }
    if (query.minMarketCap !== undefined) {
      filtered = filtered.filter((a) => a.marketCap >= query.minMarketCap);
    }
    if (query.maxMarketCap !== undefined) {
      filtered = filtered.filter((a) => a.marketCap <= query.maxMarketCap);
    }
    if (query.minChange24h !== undefined) {
      filtered = filtered.filter((a) => (a.percentChange24h ?? -Infinity) >= query.minChange24h);
    }
    if (query.maxChange24h !== undefined) {
      filtered = filtered.filter((a) => (a.percentChange24h ?? Infinity) <= query.maxChange24h);
    }
    if (query.minVolume !== undefined) {
      filtered = filtered.filter((a) => a.volume24h >= query.minVolume);
    }
    if (query.minVolMcapRatio !== undefined) {
      filtered = filtered.filter((a) => a.volumeToMarketCapRatio >= query.minVolMcapRatio);
    }

    filtered.sort((a, b) => {
      const av = a[query.sortBy] ?? 0;
      const bv = b[query.sortBy] ?? 0;
      return query.sortDir === 'asc' ? av - bv : bv - av;
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
    const safePage = Math.min(query.page, totalPages);
    const startIdx = (safePage - 1) * query.limit;
    const items = filtered.slice(startIdx, startIdx + query.limit);

    return sendSuccess(
      res,
      {
        items,
        pagination: {
          page: safePage,
          limit: query.limit,
          totalItems,
          totalPages,
        },
      },
      listingsResult.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/market/sentiment', async (_req, res, next) => {
  try {
    const result = await getMarketSentiment();
    return sendSuccess(res, result.sentiment, result.meta);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/crypto/:symbol', async (req, res, next) => {
  try {
    const { symbol } = symbolParamSchema.parse(req.params);
    const result = await getAssetBySymbol(symbol);
    if (!result.asset) {
      return sendError(res, 404, 'ASSET_NOT_FOUND', `Asset "${symbol.toUpperCase()}" was not found in the top 100 CMC listings.`);
    }

    const listingsResult = await getListings(100);
    const mlResult = await analyzeAnomalies(listingsResult.assets);
    const anomaly = mlResult.results.find((r) => r.symbol.toUpperCase() === result.asset.symbol.toUpperCase()) ?? null;

    return sendSuccess(
      res,
      {
        asset: result.asset,
        anomaly,
        mlAvailable: mlResult.available,
      },
      result.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/crypto/:symbol/quotes', async (req, res, next) => {
  try {
    const { symbol } = symbolParamSchema.parse(req.params);
    const result = await getAssetBySymbol(symbol);
    if (!result.asset) {
      return sendError(res, 404, 'ASSET_NOT_FOUND', `Asset "${symbol.toUpperCase()}" was not found.`);
    }

    const a = result.asset;
    const horizons = [
      { horizon: '1h', changePercent: a.percentChange1h },
      { horizon: '24h', changePercent: a.percentChange24h },
      { horizon: '7d', changePercent: a.percentChange7d },
      { horizon: '30d', changePercent: a.percentChange30d },
      { horizon: '60d', changePercent: a.percentChange60d },
      { horizon: '90d', changePercent: a.percentChange90d },
    ].filter((h) => h.changePercent !== null);

    return sendSuccess(
      res,
      {
        symbol: a.symbol,
        name: a.name,
        price: a.price,
        marketCap: a.marketCap,
        volume24h: a.volume24h,
        volumeToMarketCapRatio: a.volumeToMarketCapRatio,
        horizons,
        lastUpdated: a.lastUpdated,
      },
      result.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/anomalies', async (req, res, next) => {
  try {
    const query = anomaliesQuerySchema.parse(req.query);
    const listingsResult = await getListings(100);
    const mlResult = await analyzeAnomalies(listingsResult.assets, {
      contamination: query.contamination,
    });

    const results = query.onlyFlagged
      ? mlResult.results.filter((r) => r.isAnomaly)
      : mlResult.results;

    return sendSuccess(
      res,
      {
        results,
        summary: mlResult.summary,
        available: mlResult.available,
        warning: mlResult.warning ?? null,
      },
      listingsResult.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/anomalies/analyze', async (req, res, next) => {
  try {
    const body = analyzeAnomaliesBodySchema.parse(req.body ?? {});
    const listingsResult = await getListings(100);
    let targetAssets = listingsResult.assets;

    if (body.symbols && body.symbols.length > 0) {
      const symbolSet = new Set(body.symbols.map((s) => s.toUpperCase()));
      targetAssets = targetAssets.filter((a) => symbolSet.has(a.symbol.toUpperCase()));
    }

    const mlResult = await analyzeAnomalies(targetAssets, {
      contamination: body.contamination,
      bypassCache: true,
    });

    return sendSuccess(
      res,
      {
        results: mlResult.results,
        summary: mlResult.summary,
        available: mlResult.available,
        warning: mlResult.warning ?? null,
      },
      listingsResult.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/ai/research', aiRateLimiter, async (req, res, next) => {
  try {
    const body = aiResearchBodySchema.parse(req.body);
    const [overviewRes, sentimentRes, listingsRes] = await Promise.all([
      getGlobalOverview().catch(() => null),
      getMarketSentiment().catch(() => null),
      getListings(100),
    ]);

    const anomalies = await analyzeAnomalies(listingsRes.assets);

    const research = await generateMarketResearch({
      question: body.question,
      focusSymbol: body.focusSymbol,
      marketData: {
        overview: overviewRes?.overview ?? null,
        sentiment: sentimentRes?.sentiment ?? null,
        assets: listingsRes.assets,
        anomalies,
      },
    });

    return sendSuccess(res, research, listingsRes.meta);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/watchlist', async (_req, res, next) => {
  try {
    const [symbols, listingsResult] = await Promise.all([
      getWatchlistSymbols(),
      getListings(100),
    ]);
    const symbolSet = new Set(symbols.map((s) => s.toUpperCase()));
    const items = listingsResult.assets.filter((a) => symbolSet.has(a.symbol.toUpperCase()));
    return sendSuccess(
      res,
      {
        symbols,
        items,
      },
      listingsResult.meta
    );
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/watchlist', async (req, res, next) => {
  try {
    const { symbol } = watchlistAddBodySchema.parse(req.body);
    const upper = symbol.toUpperCase();
    const symbols = await addWatchlistSymbol(upper);
    return sendSuccess(res, { symbols, added: upper }, {}, 201);
  } catch (err) {
    next(err);
  }
});

apiRouter.delete('/watchlist/:symbol', async (req, res, next) => {
  try {
    const { symbol } = symbolParamSchema.parse(req.params);
    const upper = symbol.toUpperCase();
    const symbols = await removeWatchlistSymbol(upper);
    return sendSuccess(res, { symbols, removed: upper });
  } catch (err) {
    next(err);
  }
});
