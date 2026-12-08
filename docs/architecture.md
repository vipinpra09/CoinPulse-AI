# CoinPulse System Architecture

```text
React + Vite Frontend (Tailwind, TanStack Query, Recharts)
        │  (HTTPS / REST JSON — no external API keys in browser)
        ▼
Node.js / Express Backend (Helmet, CORS allowlist, Rate Limiting, Zod, Pino)
        ├── CoinMarketCap API (Pro API or Keyless Public API + TTL/Stale Cache)
        ├── Google Gemini API (@google/genai — PulseAI grounded research)
        └── Python FastAPI ML Service (Protected by X-ML-Secret header)
                └── Scikit-learn Isolation Forest + RobustScaler (PulseDetect)
```

## Responsibilities

- **Frontend (`frontend/`)**: UI rendering, interactive charts, search/filtering/sorting/pagination, client-side caching via TanStack Query, and localStorage Watchlist.
- **Backend (`backend/`)**: Central API gateway, CMC API key protection, Zod validation of both incoming requests and external CMC responses, TTL caching with stale-while-error fallback, rate limiting, Gemini AI orchestration, and ML service communication.
- **ML Service (`ml-service/`)**: Feature engineering, missing-value & zero-denominator handling, `RobustScaler` + `IsolationForest`, and statistical z-score explanations.
