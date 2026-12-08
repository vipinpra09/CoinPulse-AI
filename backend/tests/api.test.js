import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { normalizeListing } from '../src/services/cmcService.js';
import { MemoryCache } from '../src/utils/cache.js';
import { cmcGlobalMetricsResponseSchema, cmcListingsResponseSchema } from '../src/validators/cmcSchemas.js';
import { aiResearchBodySchema, listingsQuerySchema } from '../src/validators/requestSchemas.js';

describe('CMC data transformations & validation', () => {
  it('normalizes CMC listing item and guards zero market cap', () => {
    const item = {
      id: 999,
      name: 'TestCoin',
      symbol: 'TST',
      cmc_rank: 50,
      quote: {
        USD: {
          price: 12.34,
          market_cap: 0,
          volume_24h: 500000,
          percent_change_24h: 4.5,
        },
      },
    };

    const normalized = normalizeListing(item);
    assert.equal(normalized.symbol, 'TST');
    assert.equal(normalized.price, 12.34);
    assert.equal(normalized.volumeToMarketCapRatio, 0);
  });

  it('validates CMC global metrics response schema', () => {
    const sample = {
      status: { timestamp: '2026-12-08T00:00:00Z', error_code: 0 },
      data: {
        btc_dominance: 54.8,
        eth_dominance: 10.3,
        active_cryptocurrencies: 7700,
        quote: {
          USD: {
            total_market_cap: 1700000000000,
            total_volume_24h: 88000000000,
          },
        },
      },
    };
    const parsed = cmcGlobalMetricsResponseSchema.parse(sample);
    assert.equal(parsed.data.btc_dominance, 54.8);
  });

  it('rejects malformed CMC listings payload', () => {
    assert.throws(() => cmcListingsResponseSchema.parse({ status: {}, data: 'not-an-array' }));
  });
});

describe('Request validators & MemoryCache', () => {
  it('rejects overly short AI research questions', () => {
    const res = aiResearchBodySchema.safeParse({ question: 'hi' });
    assert.equal(res.success, false);
  });

  it('parses listings query defaults cleanly', () => {
    const res = listingsQuerySchema.parse({});
    assert.equal(res.page, 1);
    assert.equal(res.limit, 25);
    assert.equal(res.sortBy, 'rank');
  });

  it('tracks fresh vs stale entries in MemoryCache', () => {
    const cache = new MemoryCache(50);
    cache.set('k', { ok: true }, 50);
    assert.equal(cache.get('k').isFresh, true);
  });
});

describe('Express API routes', () => {
  it('returns 200 on GET /api/health and 400 on invalid POST /api/ai/research', async () => {
    const app = createApp();
    const server = app.listen(0);
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = await healthRes.json();
      assert.equal(healthJson.success, true);
      assert.equal(healthJson.data.status, 'ok');

      const badAiRes = await fetch(`${base}/api/ai/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'x' }),
      });
      assert.equal(badAiRes.status, 400);
      const badAiJson = await badAiRes.json();
      assert.equal(badAiJson.success, false);
      assert.equal(badAiJson.error, 'VALIDATION_ERROR');

      const notFoundRes = await fetch(`${base}/api/does-not-exist`);
      assert.equal(notFoundRes.status, 404);
    } finally {
      server.close();
    }
  });
});
