import { z } from 'zod';

export const listingsQuerySchema = z.object({
  search: z.string().trim().max(60).optional().default(''),
  sortBy: z
    .enum(['rank', 'price', 'marketCap', 'volume24h', 'percentChange24h', 'percentChange7d', 'volumeToMarketCapRatio'])
    .optional()
    .default('rank'),
  sortDir: z.enum(['asc', 'desc']).optional().default('asc'),
  minMarketCap: z.coerce.number().nonnegative().optional(),
  maxMarketCap: z.coerce.number().nonnegative().optional(),
  minChange24h: z.coerce.number().optional(),
  maxChange24h: z.coerce.number().optional(),
  minVolume: z.coerce.number().nonnegative().optional(),
  minVolMcapRatio: z.coerce.number().nonnegative().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const symbolParamSchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[a-zA-Z0-9-]+$/, 'Invalid cryptocurrency symbol'),
});

export const anomaliesQuerySchema = z.object({
  contamination: z.coerce.number().min(0.02).max(0.35).default(0.12),
  onlyFlagged: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const analyzeAnomaliesBodySchema = z.object({
  contamination: z.number().min(0.02).max(0.35).optional().default(0.12),
  symbols: z.array(z.string().trim().min(1).max(20)).max(100).optional(),
});

export const aiResearchBodySchema = z.object({
  question: z.string().trim().min(3, 'Question must be at least 3 characters').max(800, 'Question is too long'),
  focusSymbol: z
    .string()
    .trim()
    .max(20)
    .regex(/^[a-zA-Z0-9-]+$/)
    .optional(),
});

export const watchlistAddBodySchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[a-zA-Z0-9-]+$/),
});
