# CoinPulse

**Read the Market. Understand the Signal.**

CoinPulse is an AI-powered cryptocurrency market intelligence platform built for the DoraHacks **Build with CMC: API Hackathon — Round 2**. Instead of being another basic price ticker, CoinPulse combines live **CoinMarketCap API** data, **Scikit-learn Isolation Forest** anomaly detection (**PulseDetect**), and **Google Gemini** data-grounded research (**PulseAI**) to help everyday crypto users understand market conditions, unusual activity, and liquidity proxies in plain English.

> **Independent Project Notice:** CoinPulse is an independent hackathon project and is not owned, operated, endorsed, or sponsored by CoinMarketCap.

---

## Hackathon Track

**Recommended Track:** **Data and Visualisation** (with secondary alignment to **AI Agents and Automation** via grounded PulseAI research).

---

## Problem Statement

Everyday crypto users see rapid price swings and volume spikes without knowing *why* an asset stands out, whether trading activity is unusual relative to its market capitalization, or how sentiment aligns with broader market structure. Raw ticker tables rarely explain statistical outliers or separate verified facts from speculation.

## Core Product Features

- **Market Intelligence Dashboard:** Global market cap, 24h volume, BTC/ETH dominance, CMC Fear & Greed Index + 14-day trend chart, highest-volume assets chart, top gainers/losers, recent PulseDetect signals, and one-click PulseAI market briefs.
- **Market Explorer:** Searchable, sortable, paginated top-100 cryptocurrency table with market cap tier and 24h movement filters, plus Watchlist starring.
- **Asset Details:** Multi-horizon performance chart (`1h`, `24h`, `7d`, `30d`, `60d`, `90d`), supply metrics, volume-to-market-cap proxy, metadata, and per-asset PulseDetect assessment.
- **PulseDetect (ML Anomaly Detection):** Python FastAPI + Scikit-learn `IsolationForest` + `RobustScaler` pipeline that flags cross-sectional outliers and explains *why* using feature z-scores.
- **PulseAI (AI Market Research Assistant):** Conversational research assistant powered by Google Gemini (`@google/genai`), strictly grounded in live retrieved CMC + PulseDetect context with explicit timestamps and limitations.
- **PulseScan (Smart Screener):** Presets (Unusual Volume, High Market Activity, Strong Gainers/Losers, PulseDetect Outliers) and custom numerical filters.
- **PulseRisk (Risk Indicators):** Transparent price-swing, turnover-proxy (`Volume / Market Cap`), and experimental composite dispersion indicators with documented assumptions.
- **Watchlist:** No-login personal watchlist persisted in `localStorage` with live CMC metrics.

---

## Architecture

```text
React + Vite Frontend (Tailwind, TanStack Query, Recharts)
        │  (REST JSON — no API keys in browser)
        ▼
Node.js / Express Backend (Helmet, CORS, Rate Limiting, Zod, Pino)
        ├── CoinMarketCap API (Pro API or Keyless Public API + TTL/Stale Cache)
        ├── Google Gemini API (@google/genai)
        └── Python FastAPI ML Service (X-ML-Secret auth)
                └── Scikit-learn Isolation Forest + RobustScaler
```

See [docs/architecture.md](docs/architecture.md) for details.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Axios, Zod, Helmet, CORS, Express Rate Limit, Pino
- **ML Service:** Python, FastAPI, NumPy, Pandas, Scikit-learn (`IsolationForest`, `RobustScaler`)
- **AI:** Google Gemini API (`@google/genai`)

---

## Installation & Local Development

### 1. Environment Variables

Copy `.env.example` to `.env` at the repository root:

```bash
cp .env.example .env
```

- `CMC_API_KEY`: Optional for prototyping (if empty, CoinPulse automatically uses CoinMarketCap's official Keyless Public API at `https://pro-api.coinmarketcap.com/public-api`). Set your Pro/Basic key for authenticated access.
- `GEMINI_API_KEY`: Google Gemini API key for PulseAI (if empty, PulseAI returns a deterministic, data-grounded summary fallback).
- `ML_SERVICE_SECRET`: Shared internal secret between Node.js and FastAPI.

### 2. Start Python ML Service

```bash
cd ml-service
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 3. Start Node.js Backend

```bash
cd backend
npm install
npm run dev
```

### 4. Start React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## API Endpoints

### Backend REST API (`/api`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend, CMC mode, and ML service health status |
| `GET` | `/api/market/overview` | Global metrics, Fear & Greed sentiment, gainers, losers, highest volume |
| `GET` | `/api/market/listings` | Searchable, sortable, filterable, paginated listings |
| `GET` | `/api/market/sentiment` | Fear & Greed latest value & 30d history |
| `GET` | `/api/crypto/:symbol` | Asset details, CMC metadata, and PulseDetect assessment |
| `GET` | `/api/crypto/:symbol/quotes` | Multi-horizon price changes (`1h`–`90d`) |
| `GET` | `/api/anomalies` | PulseDetect ML anomaly results & summary |
| `POST` | `/api/anomalies/analyze` | Fresh ML analysis with custom contamination or symbol subset |
| `POST` | `/api/ai/research` | Grounded PulseAI research response |
| `GET/POST/DELETE` | `/api/watchlist` | Watchlist API endpoints (frontend uses `localStorage`) |

---

## CoinMarketCap Endpoints & Evidence

CoinPulse uses:
- `/v1/global-metrics/quotes/latest`
- `/v1/cryptocurrency/listings/latest`
- `/v3/fear-and-greed/latest`
- `/v3/fear-and-greed/historical`
- `/v2/cryptocurrency/info`

Full redacted request/response evidence and plan capability notes are documented in [docs/api-integration.md](docs/api-integration.md).

---

## ML Methodology & Gemini Integration

- **PulseDetect:** See [docs/ml-methodology.md](docs/ml-methodology.md). Isolation Forest detects statistical outliers, not future price direction.
- **PulseAI:** Node.js retrieves live CMC metrics and PulseDetect results first, injects them as structured JSON context into Gemini, instructs the model never to invent figures or reveal secrets, and separates observed facts from interpretation.

---

## Security Measures

See [docs/security.md](docs/security.md) for Helmet headers, CORS allowlist, rate limiting, Zod validation, secret redaction, and `X-ML-Secret` internal auth.

---

## Testing

```bash
# Backend tests (Node test runner)
cd backend && npm test

# Python ML service tests (pytest)
cd ml-service && .\.venv\Scripts\python.exe -m pytest -v

# Frontend production build check
cd frontend && npm run build
```

---

## Deployment

- **Frontend:** Deploy `frontend/` to **Vercel** (`VITE_API_BASE_URL` pointing to the deployed backend `/api`).
- **Backend:** Deploy `backend/` to **Render** (Node.js Web Service, `npm start`).
- **ML Service:** Deploy `ml-service/` to **Render** (Python Web Service, `uvicorn main:app --host 0.0.0.0 --port $PORT`).

---

## Disclaimer

CoinPulse is for informational and educational purposes only. Nothing in this application constitutes financial, investment, trading, or legal advice.
