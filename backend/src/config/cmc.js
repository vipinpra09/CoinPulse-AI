import { env } from './env.js';

export const cmcConfig = {
  baseUrl: env.CMC_BASE_URL.replace(/\/+$/, ''),
  apiKey: env.CMC_API_KEY.trim(),
  useKeyless: env.CMC_API_KEY.trim().length === 0,
  timeoutMs: env.CMC_TIMEOUT_MS,
  cacheTtlMs: env.CMC_CACHE_TTL_SECONDS * 1000,
  maxRetries: env.CMC_MAX_RETRIES,
  endpoints: {
    globalMetricsLatest: '/v1/global-metrics/quotes/latest',
    listingsLatest: '/v1/cryptocurrency/listings/latest',
    quotesLatest: '/v3/cryptocurrency/quotes/latest',
    cryptoInfo: '/v2/cryptocurrency/info',
    fearAndGreedLatest: '/v3/fear-and-greed/latest',
    fearAndGreedHistorical: '/v3/fear-and-greed/historical',
    altcoinSeasonLatest: '/v1/altcoin-season-index/latest',
    cmc100Latest: '/v3/index/cmc100-latest',
  },
};
