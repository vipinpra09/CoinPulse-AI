/**
 * In-memory TTL cache with stale-data fallback support.
 * Stores fetched payloads alongside fetchedAt timestamp so callers can
 * serve stale data gracefully if an upstream API temporarily fails or rate-limits.
 */
export class MemoryCache {
  constructor(defaultTtlMs = 120_000) {
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;

    const now = Date.now();
    const isFresh = now - entry.fetchedAt <= entry.ttlMs;
    return {
      value: entry.value,
      fetchedAt: entry.fetchedAt,
      isFresh,
      ageSeconds: Math.round((now - entry.fetchedAt) / 1000),
    };
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.store.set(key, {
      value,
      fetchedAt: Date.now(),
      ttlMs,
    });
  }

  delete(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

export const marketCache = new MemoryCache();
