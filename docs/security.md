# Security Architecture

CoinPulse implements defense-in-depth across all three tiers:

1. **Secret Management:**
   - `CMC_API_KEY`, `GEMINI_API_KEY`, and `ML_SERVICE_SECRET` live strictly on the backend/ML service via environment variables.
   - `.env` is excluded in `.gitignore`; `.env.example` contains placeholders only.
   - Pino logger redacts `authorization`, `x-cmc_pro_api_key`, `x-ml-secret`, and key fields.
2. **Network & HTTP Hardening:**
   - `helmet` security headers enabled on Express.
   - Explicit `CORS_ORIGIN` allowlist (no wildcard `*` in production).
   - Request body size capped at `64kb`.
   - Rate limiting: 120 req/min general API, 15 req/min on `/api/ai/research`.
3. **Input & Upstream Validation:**
   - All query params, path params, and JSON bodies validated with Zod.
   - External CoinMarketCap responses validated with Zod schemas before normalization.
   - Safe error handler strips stack traces and internal service details from client responses.
4. **Service-to-Service Auth:**
   - Python ML `/internal/analyze` requires `X-ML-Secret` matching `ML_SERVICE_SECRET` and disables public Swagger/ReDoc docs.
5. **AI Prompt Grounding & Injection Defense:**
   - PulseAI receives structured, retrieved market context and explicitly instructs Gemini not to invent metrics or reveal system instructions/secrets.
