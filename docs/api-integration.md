# CoinMarketCap API Integration & Evidence

CoinPulse integrates directly with the **CoinMarketCap API** from the Node.js / Express backend (`backend/src/services/cmcService.js`). The frontend never calls CoinMarketCap directly.

## Access Modes

CoinPulse supports two official CoinMarketCap access paths via `backend/src/config/cmc.js`:

1. **Authenticated Pro / Basic API** (when `CMC_API_KEY` is set):
   - Base URL: `https://pro-api.coinmarketcap.com`
   - Header: `X-CMC_PRO_API_KEY: [REDACTED]`
2. **CoinMarketCap Keyless Public API** (when `CMC_API_KEY` is empty, for zero-setup prototyping):
   - Base URL: `https://pro-api.coinmarketcap.com/public-api`
   - Returns the same JSON `status` + `data` envelope as the Pro API.

## Endpoints Used

| Endpoint | Path | Parameters | Purpose in CoinPulse |
|---|---|---|---|
| Global Metrics Latest | `/v1/global-metrics/quotes/latest` | `convert=USD` | Global market cap, 24h volume, BTC/ETH dominance, active cryptocurrencies, DeFi/stablecoin/derivatives totals |
| Cryptocurrency Listings Latest | `/v1/cryptocurrency/listings/latest` | `start=1&limit=100&convert=USD` | Dashboard top gainers/losers/volume, Market Explorer, PulseScan, PulseRisk, Watchlist, and PulseDetect ML feature matrix |
| Fear & Greed Latest | `/v3/fear-and-greed/latest` | — | Market sentiment KPI card (0–100 score + classification) |
| Fear & Greed Historical | `/v3/fear-and-greed/historical` | `limit=30` | 14-day Market Sentiment Trend area chart on Dashboard |
| Cryptocurrency Info | `/v2/cryptocurrency/info` | `id=<cmc_id>` | Asset logo, description, and official website URL on Asset Details page |

## Actual Request & Redacted Response Evidence

### 1. Global Metrics (`/v1/global-metrics/quotes/latest`)

**Request (credentials redacted):**
```http
GET https://pro-api.coinmarketcap.com/public-api/v1/global-metrics/quotes/latest?convert=USD
Accept: application/json
# When authenticated:
# X-CMC_PRO_API_KEY: [REDACTED]
```

**Observed Live Response Excerpt:**
```json
{
  "data": {
    "btc_dominance": 54.821736554972,
    "eth_dominance": 10.332824545412,
    "active_cryptocurrencies": 7763,
    "total_cryptocurrencies": 40338,
    "active_market_pairs": 105200,
    "active_exchanges": 989,
    "last_updated": "2026-12-06T17:44:59.999Z",
    "quote": {
      "USD": {
        "total_market_cap": 1705912309006.9578,
        "total_volume_24h": 88939592636.33,
        "total_market_cap_yesterday_percentage_change": 3.69928659,
        "total_volume_24h_yesterday_percentage_change": -61.93208634,
        "defi_market_cap": 53819847962.97738,
        "stablecoin_market_cap": 264318292867.90253,
        "derivatives_volume_24h": 724012781456.756,
        "last_updated": "2026-12-06T17:44:59.999Z"
      }
    }
  },
  "status": {
    "timestamp": "2026-12-06T17:46:02.141Z",
    "error_code": 0,
    "error_message": null,
    "credit_count": 1
  }
}
```

### 2. Cryptocurrency Listings (`/v1/cryptocurrency/listings/latest`)

**Request:**
```http
GET https://pro-api.coinmarketcap.com/public-api/v1/cryptocurrency/listings/latest?start=1&limit=2&convert=USD
Accept: application/json
```

**Observed Live Response Excerpt:**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Bitcoin",
      "symbol": "BTC",
      "cmc_rank": 1,
      "circulating_supply": 20119925,
      "max_supply": 21000000,
      "last_updated": "2026-12-08T15:24:57.040Z",
      "quote": {
        "USD": {
          "price": 46661.28087873638,
          "volume_24h": 31308954894.804882,
          "volume_change_24h": -29.808341703641,
          "percent_change_1h": -1.74434137833,
          "percent_change_24h": -1.113378351261,
          "percent_change_7d": -23.124663785411,
          "percent_change_30d": -38.537592159027,
          "market_cap": 938821471684.11,
          "market_cap_dominance": 55.0636
        }
      }
    }
  ],
  "status": {
    "timestamp": "2026-12-08T15:25:02.292Z",
    "error_code": 0,
    "credit_count": 1,
    "total_count": 7752
  }
}
```

### 3. Fear & Greed Index (`/v3/fear-and-greed/latest`)

**Observed Live Response Excerpt:**
```json
{
  "data": {
    "value": 3,
    "update_time": "2026-12-06T17:38:10.030Z",
    "value_classification": "Extreme fear"
  },
  "status": {
    "timestamp": "2026-12-06T17:47:26.303Z",
    "error_code": "0",
    "credit_count": 1
  }
}
```

## Capabilities & Limitations

- **Historical OHLCV / K-Line:** Direct `/v1/k-line/candles?symbol=BTC` returned HTTP 500 on the Keyless endpoint (requires pair/contract parameters rather than a bare symbol). Instead of fabricating candlestick charts, CoinPulse uses the verified multi-horizon percentage changes (`1h`, `24h`, `7d`, `30d`, `60d`, `90d`) from `/v1/cryptocurrency/listings/latest` and historical daily points from `/v3/fear-and-greed/historical`.
- **Rate Limits & Caching:** The Basic tier provides 15,000 monthly credits at 50 req/min. CoinPulse caches listings and global metrics for 120s (and Fear & Greed for 300s) with in-flight request deduplication and stale-while-error fallback.
