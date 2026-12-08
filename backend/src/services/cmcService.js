import axios from 'axios';
import { cmcConfig } from '../config/cmc.js';
import { marketCache } from '../utils/cache.js';
import { logger } from '../utils/logger.js';
import {
  cmcFearAndGreedHistoricalSchema,
  cmcFearAndGreedLatestSchema,
  cmcGlobalMetricsResponseSchema,
  cmcListingsResponseSchema,
} from '../validators/cmcSchemas.js';

const inFlightRequests = new Map();
const cmcCallLogs = [];

function recordCmcCall(entry) {
  cmcCallLogs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (cmcCallLogs.length > 40) {
    cmcCallLogs.length = 40;
  }
}

export function getCmcCallLogs() {
  return cmcCallLogs;
}

function buildCmcClient() {
  const headers = {
    Accept: 'application/json',
  };
  if (!cmcConfig.useKeyless && cmcConfig.apiKey) {
    headers['X-CMC_PRO_API_KEY'] = cmcConfig.apiKey;
  }

  return axios.create({
    baseURL: cmcConfig.baseUrl,
    timeout: cmcConfig.timeoutMs,
    headers,
  });
}

const cmcClient = buildCmcClient();

function resolvePath(endpointPath) {
  return cmcConfig.useKeyless ? `/public-api${endpointPath}` : endpointPath;
}

function isRetryableError(err) {
  if (!err.response) return true; // network / timeout
  const status = err.response.status;
  return status === 429 || status >= 500;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(endpointPath, params = {}) {
  const urlPath = resolvePath(endpointPath);
  const requestKey = `${urlPath}:${JSON.stringify(params)}`;

  if (inFlightRequests.has(requestKey)) {
    return inFlightRequests.get(requestKey);
  }

  const promise = (async () => {
    let lastError;
    for (let attempt = 0; attempt <= cmcConfig.maxRetries; attempt++) {
      const startedAt = Date.now();
      try {
        const response = await cmcClient.get(urlPath, { params });
        recordCmcCall({
          endpoint: endpointPath,
          mode: cmcConfig.useKeyless ? 'keyless' : 'pro',
          status: response.status,
          latencyMs: Date.now() - startedAt,
          creditCount: response.data?.status?.credit_count ?? 1,
          params,
          sample: response.data?.status ?? null,
        });
        return response.data;
      } catch (err) {
        lastError = err;
        recordCmcCall({
          endpoint: endpointPath,
          mode: cmcConfig.useKeyless ? 'keyless' : 'pro',
          status: err.response?.status ?? 0,
          latencyMs: Date.now() - startedAt,
          creditCount: 0,
          params,
          error: err.message,
        });
        const canRetry = attempt < cmcConfig.maxRetries && isRetryableError(err);
        logger.warn(
          {
            endpoint: endpointPath,
            attempt: attempt + 1,
            status: err.response?.status,
            message: err.message,
            willRetry: canRetry,
          },
          'CoinMarketCap API request failed'
        );
        if (!canRetry) break;
        await sleep(350 * (attempt + 1));
      }
    }
    throw lastError;
  })();

  inFlightRequests.set(requestKey, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(requestKey);
  }
}

async function getCachedOrFetch(cacheKey, fetcher, ttlMs = cmcConfig.cacheTtlMs) {
  const cached = marketCache.get(cacheKey);
  if (cached && cached.isFresh) {
    return {
      ...cached.value,
      meta: {
        cached: true,
        stale: false,
        cacheAgeSeconds: cached.ageSeconds,
        sourceMode: cmcConfig.useKeyless ? 'cmc-keyless' : 'cmc-pro',
        fetchedAt: new Date(cached.fetchedAt).toISOString(),
      },
    };
  }

  try {
    const freshData = await fetcher();
    marketCache.set(cacheKey, freshData, ttlMs);
    return {
      ...freshData,
      meta: {
        cached: false,
        stale: false,
        cacheAgeSeconds: 0,
        sourceMode: cmcConfig.useKeyless ? 'cmc-keyless' : 'cmc-pro',
        fetchedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    if (cached) {
      logger.warn({ cacheKey, err: err.message }, 'Serving stale cached CMC data after upstream failure');
      return {
        ...cached.value,
        meta: {
          cached: true,
          stale: true,
          cacheAgeSeconds: cached.ageSeconds,
          sourceMode: cmcConfig.useKeyless ? 'cmc-keyless' : 'cmc-pro',
          fetchedAt: new Date(cached.fetchedAt).toISOString(),
          warning: 'Upstream CMC API temporarily unavailable; displaying cached data.',
        },
      };
    }
    throw err;
  }
}

export function normalizeListing(item) {
  const usd = item.quote.USD;
  const price = usd.price ?? 0;
  const marketCap = usd.market_cap ?? 0;
  const volume24h = usd.volume_24h ?? 0;
  const volumeToMarketCapRatio = marketCap > 0 ? volume24h / marketCap : 0;

  return {
    id: item.id,
    rank: item.cmc_rank ?? null,
    name: item.name,
    symbol: item.symbol,
    slug: item.slug ?? item.symbol.toLowerCase(),
    price,
    marketCap,
    volume24h,
    cexVolume24h: usd.cex_volume_24h ?? null,
    dexVolume24h: usd.dex_volume_24h ?? null,
    volumeChange24h: usd.volume_change_24h ?? null,
    volumeToMarketCapRatio,
    percentChange1h: usd.percent_change_1h ?? null,
    percentChange24h: usd.percent_change_24h ?? null,
    percentChange7d: usd.percent_change_7d ?? null,
    percentChange30d: usd.percent_change_30d ?? null,
    percentChange60d: usd.percent_change_60d ?? null,
    percentChange90d: usd.percent_change_90d ?? null,
    marketCapDominance: usd.market_cap_dominance ?? null,
    fullyDilutedMarketCap: usd.fully_diluted_market_cap ?? null,
    circulatingSupply: item.circulating_supply ?? null,
    totalSupply: item.total_supply ?? null,
    maxSupply: item.max_supply ?? null,
    numMarketPairs: item.num_market_pairs ?? null,
    tags: item.tags ?? [],
    lastUpdated: usd.last_updated ?? item.last_updated ?? null,
  };
}

export async function getGlobalOverview() {
  return getCachedOrFetch('cmc:global-overview', async () => {
    const raw = await fetchWithRetry(cmcConfig.endpoints.globalMetricsLatest, { convert: 'USD' });
    const parsed = cmcGlobalMetricsResponseSchema.parse(raw);
    const d = parsed.data;
    const usd = d.quote.USD;

    return {
      overview: {
        totalMarketCap: usd.total_market_cap,
        totalVolume24h: usd.total_volume_24h,
        marketCapChange24h: usd.total_market_cap_yesterday_percentage_change ?? null,
        volumeChange24h: usd.total_volume_24h_yesterday_percentage_change ?? null,
        btcDominance: d.btc_dominance,
        ethDominance: d.eth_dominance ?? null,
        btcDominanceChange24h: d.btc_dominance_24h_percentage_change ?? null,
        ethDominanceChange24h: d.eth_dominance_24h_percentage_change ?? null,
        activeCryptocurrencies: d.active_cryptocurrencies ?? null,
        activeMarketPairs: d.active_market_pairs ?? null,
        activeExchanges: d.active_exchanges ?? null,
        altcoinMarketCap: usd.altcoin_market_cap ?? null,
        defiMarketCap: usd.defi_market_cap ?? null,
        defiVolume24h: usd.defi_volume_24h ?? null,
        stablecoinMarketCap: usd.stablecoin_market_cap ?? null,
        stablecoinVolume24h: usd.stablecoin_volume_24h ?? null,
        derivativesVolume24h: usd.derivatives_volume_24h ?? null,
        lastUpdated: usd.last_updated ?? d.last_updated ?? parsed.status.timestamp ?? new Date().toISOString(),
      },
    };
  });
}

export async function getListings(limit = 100) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  return getCachedOrFetch(`cmc:listings:${safeLimit}`, async () => {
    const raw = await fetchWithRetry(cmcConfig.endpoints.listingsLatest, {
      start: 1,
      limit: safeLimit,
      convert: 'USD',
    });
    const parsed = cmcListingsResponseSchema.parse(raw);
    const assets = parsed.data.map(normalizeListing);

    return {
      assets,
      totalCount: assets.length,
      lastUpdated: parsed.status.timestamp ?? new Date().toISOString(),
    };
  });
}

export async function getMarketSentiment() {
  return getCachedOrFetch(
    'cmc:sentiment',
    async () => {
      const [latestRaw, histRaw] = await Promise.allSettled([
        fetchWithRetry(cmcConfig.endpoints.fearAndGreedLatest),
        fetchWithRetry(cmcConfig.endpoints.fearAndGreedHistorical, { limit: 30 }),
      ]);

      if (latestRaw.status === 'rejected') {
        throw latestRaw.reason;
      }

      const latestParsed = cmcFearAndGreedLatestSchema.parse(latestRaw.value);
      let history = [];

      if (histRaw.status === 'fulfilled') {
        const parsedHist = cmcFearAndGreedHistoricalSchema.safeParse(histRaw.value);
        if (parsedHist.success) {
          history = parsedHist.data.data
            .map((point) => ({
              value: point.value,
              classification: point.value_classification,
              timestamp:
                typeof point.timestamp === 'number'
                  ? new Date(point.timestamp * 1000).toISOString()
                  : Number.isFinite(Number(point.timestamp))
                    ? new Date(Number(point.timestamp) * 1000).toISOString()
                    : String(point.timestamp),
            }))
            .reverse();
        }
      }

      return {
        sentiment: {
          value: latestParsed.data.value,
          classification: latestParsed.data.value_classification,
          lastUpdated: latestParsed.data.update_time,
          history,
        },
      };
    },
    300_000 // Fear & Greed updates daily; 5-min cache
  );
}

export async function getAssetBySymbol(symbol) {
  const upper = symbol.trim().toUpperCase();
  const listingsResult = await getListings(100);
  const found = listingsResult.assets.find((a) => a.symbol.toUpperCase() === upper);

  if (!found) {
    return { asset: null, meta: listingsResult.meta };
  }

  // Optionally enrich with /v2/cryptocurrency/info (logo, description, urls)
  let info = null;
  try {
    const infoResult = await getCachedOrFetch(
      `cmc:info:${found.id}`,
      async () => {
        const raw = await fetchWithRetry(cmcConfig.endpoints.cryptoInfo, { id: found.id });
        const entry = raw?.data?.[String(found.id)];
        if (!entry) return { info: null };
        return {
          info: {
            description: entry.description ?? null,
            logo: entry.logo ?? null,
            category: entry.category ?? null,
            urls: entry.urls ?? {},
          },
        };
      },
      3_600_000 // 1 hour cache for static metadata
    );
    info = infoResult.info;
  } catch (err) {
    logger.warn({ symbol: upper, err: err.message }, 'Failed to fetch optional CMC metadata');
  }

  return {
    asset: {
      ...found,
      info,
    },
    meta: listingsResult.meta,
  };
}
