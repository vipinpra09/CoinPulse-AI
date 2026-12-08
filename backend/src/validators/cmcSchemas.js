import { z } from 'zod';

const cmcStatusSchema = z.object({
  timestamp: z.string().optional(),
  error_code: z.union([z.number(), z.string()]).optional(),
  error_message: z.string().nullable().optional(),
  credit_count: z.number().optional(),
});

const globalQuoteUsdSchema = z.object({
  total_market_cap: z.number(),
  total_volume_24h: z.number(),
  total_market_cap_yesterday_percentage_change: z.number().nullable().optional(),
  total_volume_24h_yesterday_percentage_change: z.number().nullable().optional(),
  altcoin_market_cap: z.number().nullable().optional(),
  altcoin_volume_24h: z.number().nullable().optional(),
  defi_market_cap: z.number().nullable().optional(),
  defi_volume_24h: z.number().nullable().optional(),
  stablecoin_market_cap: z.number().nullable().optional(),
  stablecoin_volume_24h: z.number().nullable().optional(),
  derivatives_volume_24h: z.number().nullable().optional(),
  last_updated: z.string().optional(),
});

export const cmcGlobalMetricsResponseSchema = z.object({
  status: cmcStatusSchema,
  data: z.object({
    btc_dominance: z.number(),
    eth_dominance: z.number().nullable().optional(),
    active_cryptocurrencies: z.number().nullable().optional(),
    total_cryptocurrencies: z.number().nullable().optional(),
    active_market_pairs: z.number().nullable().optional(),
    active_exchanges: z.number().nullable().optional(),
    btc_dominance_24h_percentage_change: z.number().nullable().optional(),
    eth_dominance_24h_percentage_change: z.number().nullable().optional(),
    last_updated: z.string().optional(),
    quote: z.object({
      USD: globalQuoteUsdSchema,
    }),
  }),
});

const listingQuoteUsdSchema = z.object({
  price: z.number().nullable(),
  volume_24h: z.number().nullable().optional(),
  cex_volume_24h: z.number().nullable().optional(),
  dex_volume_24h: z.number().nullable().optional(),
  volume_change_24h: z.number().nullable().optional(),
  percent_change_1h: z.number().nullable().optional(),
  percent_change_24h: z.number().nullable().optional(),
  percent_change_7d: z.number().nullable().optional(),
  percent_change_30d: z.number().nullable().optional(),
  percent_change_60d: z.number().nullable().optional(),
  percent_change_90d: z.number().nullable().optional(),
  market_cap: z.number().nullable().optional(),
  market_cap_dominance: z.number().nullable().optional(),
  fully_diluted_market_cap: z.number().nullable().optional(),
  last_updated: z.string().optional(),
});

export const cmcListingItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  symbol: z.string(),
  slug: z.string().optional(),
  cmc_rank: z.number().nullable().optional(),
  num_market_pairs: z.number().nullable().optional(),
  circulating_supply: z.number().nullable().optional(),
  total_supply: z.number().nullable().optional(),
  max_supply: z.number().nullable().optional(),
  date_added: z.string().nullable().optional(),
  last_updated: z.string().optional(),
  tags: z.array(z.string()).optional(),
  quote: z.object({
    USD: listingQuoteUsdSchema,
  }),
});

export const cmcListingsResponseSchema = z.object({
  status: cmcStatusSchema,
  data: z.array(cmcListingItemSchema),
});

export const cmcFearAndGreedLatestSchema = z.object({
  status: cmcStatusSchema,
  data: z.object({
    value: z.number(),
    value_classification: z.string(),
    update_time: z.string(),
  }),
});

export const cmcFearAndGreedHistoricalSchema = z.object({
  status: cmcStatusSchema,
  data: z.array(
    z.object({
      value: z.union([z.number(), z.string()]).transform(Number),
      value_classification: z.string(),
      timestamp: z.union([z.string(), z.number()]),
    })
  ),
});
