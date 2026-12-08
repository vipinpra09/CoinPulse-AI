export function MethodologyPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
          About CoinPulse &amp; Methodology
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Read the Market. Understand the Signal. — Architecture, CoinMarketCap API usage, ML design, and limitations.
        </p>
      </div>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0F172A]">1. Architecture Overview</h2>
        <p className="text-sm leading-relaxed text-[#64748B]">
          CoinPulse uses a three-tier architecture: a <strong>React + Vite</strong> frontend
          communicating exclusively with a <strong>Node.js / Express</strong> API gateway, which
          orchestrates <strong>CoinMarketCap API</strong> data retrieval,{' '}
          <strong>Google Gemini</strong> market research (PulseAI), and a{' '}
          <strong>Python FastAPI + Scikit-learn</strong> microservice (PulseDetect). API keys and
          internal service secrets never leave the backend.
        </p>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0F172A]">
          2. CoinMarketCap Endpoints Used
        </h2>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#64748B]">
          <li>
            <code className="font-mono text-xs text-[#0F172A]">/v1/global-metrics/quotes/latest</code>{' '}
            — Global market cap, 24h volume, BTC/ETH dominance, active cryptocurrencies.
          </li>
          <li>
            <code className="font-mono text-xs text-[#0F172A]">/v1/cryptocurrency/listings/latest</code>{' '}
            — Ranked top 100 cryptocurrency prices, market caps, volumes, and 1h/24h/7d/30d/60d/90d changes.
          </li>
          <li>
            <code className="font-mono text-xs text-[#0F172A]">/v3/fear-and-greed/latest</code> &amp;{' '}
            <code className="font-mono text-xs text-[#0F172A]">/v3/fear-and-greed/historical</code>{' '}
            — CMC Crypto Fear &amp; Greed Index and recent sentiment trajectory.
          </li>
          <li>
            <code className="font-mono text-xs text-[#0F172A]">/v2/cryptocurrency/info</code>{' '}
            — Asset descriptions, logos, and official website links.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0F172A]">
          3. PulseDetect ML Methodology &amp; Limitations
        </h2>
        <p className="text-sm leading-relaxed text-[#64748B]">
          PulseDetect applies <strong>RobustScaler</strong> followed by{' '}
          <strong>Isolation Forest</strong> (<code className="font-mono text-xs">n_estimators=150</code>)
          on 6 cross-sectional features: 24h price change, absolute 24h price move, 7d price change,
          volume-to-market-cap ratio, log(1 + 24h volume), and 24h volume change.
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#64748B]">
          <li>
            <strong>No native feature attribution:</strong> Isolation Forest outputs a multivariate
            outlier score; CoinPulse computes feature z-scores separately to explain which metrics
            deviated most from the peer mean.
          </li>
          <li>
            <strong>Non-predictive:</strong> An anomaly flag indicates unusual observed market
            activity, not future price direction, fraud, or a guaranteed trading opportunity.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0F172A]">4. Disclaimer</h2>
        <p className="text-sm leading-relaxed text-[#64748B]">
          CoinPulse is an independent hackathon project built for the DoraHacks Build with CMC:
          API Hackathon — Round 2. It is not owned, operated, endorsed, or sponsored by
          CoinMarketCap. All analytics, AI summaries, and ML signals are for informational and
          educational purposes only and do not constitute financial or investment advice.
        </p>
      </section>
    </div>
  );
}
