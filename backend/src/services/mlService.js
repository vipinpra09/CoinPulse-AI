import axios from 'axios';
import { z } from 'zod';
import { env } from '../config/env.js';
import { marketCache } from '../utils/cache.js';
import { logger } from '../utils/logger.js';
import { detectAnomaliesInProcess } from './isolationForestFallback.js';

const mlClient = axios.create({
  baseURL: env.ML_SERVICE_URL.replace(/\/+$/, ''),
  timeout: env.ML_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'X-ML-Secret': env.ML_SERVICE_SECRET,
  },
});

const mlAnomalyItemSchema = z.object({
  symbol: z.string(),
  name: z.string().optional(),
  isAnomaly: z.boolean(),
  anomalyScore: z.number(),
  severity: z.enum(['normal', 'moderate', 'high']),
  label: z.string(),
  explanation: z.string(),
  unusualFeatures: z.array(
    z.object({
      feature: z.string(),
      label: z.string(),
      value: z.number().nullable(),
      zScore: z.number().nullable(),
      direction: z.enum(['high', 'low', 'normal']),
    })
  ),
  timestamp: z.string(),
});

const mlAnalyzeResponseSchema = z.object({
  results: z.array(mlAnomalyItemSchema),
  summary: z.object({
    totalAnalyzed: z.number(),
    anomalyCount: z.number(),
    contamination: z.number(),
    model: z.string(),
    methodologyNote: z.string(),
    generatedAt: z.string(),
  }),
});

export async function analyzeAnomalies(assets, options = {}) {
  const contamination = options.contamination ?? 0.1;
  const cacheKey = `ml:anomalies:${assets.length}:${contamination}`;
  const cached = marketCache.get(cacheKey);
  if (cached && cached.isFresh && !options.bypassCache) {
    return {
      ...cached.value,
      available: true,
      cached: true,
    };
  }

  if (process.env.VERCEL === '1' && !process.env.ML_SERVICE_URL) {
    const inProcess = detectAnomaliesInProcess(assets, contamination);
    marketCache.set(cacheKey, inProcess, 90_000);
    return {
      ...inProcess,
      available: true,
      cached: false,
    };
  }

  try {
    const payload = {
      contamination,
      assets: assets.map((a) => ({
        symbol: a.symbol,
        name: a.name,
        price: a.price,
        marketCap: a.marketCap,
        volume24h: a.volume24h,
        volumeToMarketCapRatio: a.volumeToMarketCapRatio,
        percentChange1h: a.percentChange1h,
        percentChange24h: a.percentChange24h,
        percentChange7d: a.percentChange7d,
        percentChange30d: a.percentChange30d,
        volumeChange24h: a.volumeChange24h,
        lastUpdated: a.lastUpdated,
      })),
    };

    const response = await mlClient.post('/internal/analyze', payload);
    const parsed = mlAnalyzeResponseSchema.parse(response.data);
    marketCache.set(cacheKey, parsed, 90_000);

    return {
      ...parsed,
      available: true,
      cached: false,
    };
  } catch (err) {
    logger.warn(
      {
        err: err.message,
        status: err.response?.status,
      },
      'Python ML service unavailable; degrading gracefully'
    );

    if (cached) {
      return {
        ...cached.value,
        available: true,
        cached: true,
        stale: true,
      };
    }

    const inProcess = detectAnomaliesInProcess(assets, contamination);
    marketCache.set(cacheKey, inProcess, 90_000);
    return {
      ...inProcess,
      available: true,
      cached: false,
    };
  }
}

export async function checkMlHealth() {
  if (process.env.VERCEL === '1' && !process.env.ML_SERVICE_URL) {
    const inProcess = detectAnomaliesInProcess(assets, contamination);
    marketCache.set(cacheKey, inProcess, 90_000);
    return {
      ...inProcess,
      available: true,
      cached: false,
    };
  }

  try {
    const response = await mlClient.get('/health', { timeout: 3000 });
    return { status: 'ok', details: response.data };
  } catch (err) {
    return { status: 'unavailable', error: err.message };
  }
}
