export function MethodologyPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-white">
          About CoinPulse &amp; Methodology
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Read the Market. Understand the Signal. — Architecture, CoinMarketCap API usage, ML design, and limitations.
        </p>
      </div>

      <section className="rounded-xl border border-[#27272A] bg-[#111114] p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-white">1. Architecture Overview</h2>
        <p className="text-sm leading-relaxed text-[#A1A1AA]">
          CoinPulse uses a full-stack architecture: a <strong className="text-white">React + Vite</strong>{' '}
          frontend communicating exclusively with a <strong className="text-white">Node.js / Express</strong>{' '}
          API gateway, which orchestrates <strong className="text-white">CoinMarketCap Pro API</strong>{' '}
          data retrieval, <strong className="text-white">Neon PostgreSQL</strong> persistence,{' '}
          <strong className="text-white">Google Gemini</strong> market research (PulseAI), and a{' '}
          <strong className="text-white">Python FastAPI + Scikit-learn</strong> microservice (PulseDetect).
        </p>
      </section>

      <section className="rounded-xl border border-[#27272A] bg-[#111114] p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-white">
          2. CoinMarketCap Endpoints Used
        </h2>
        <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#A1A1AA]">
          <li>
            <code className="font-mono text-xs text-white">/v1/global-metrics/quotes/latest</code>{' '}
            — Global market cap, 24h volume, BTC/ETH dominance, active cryptocurrencies.
          </li>
          <li>
            <code className="font-mono text-xs text-white">/v1/cryptocurrency/listings/latest</code>{' '}
            — Ranked top 100 cryptocurrency prices, market caps, volumes, and 1h/24h/7d/30d/60d/90d changes.
          </li>
          <li>
            <code className="font-mono text-xs text-white">/v3/fear-and-greed/latest</code> &amp;{' '}
            <code className="font-mono text-xs text-white">/v3/fear-and-greed/historical</code>{' '}
            — CMC Crypto Fear &amp; Greed Index and recent sentiment trajectory.
          </li>
          <li>
            <code className="font-mono text-xs text-white">/v2/cryptocurrency/info</code>{' '}
            — Asset descriptions, logos, and official website links.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-[#27272A] bg-[#111114] p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-white">3. Disclaimer</h2>
        <p className="text-sm leading-relaxed text-[#A1A1AA]">
          CoinPulse is an independent hackathon project built for the DoraHacks Build with CMC:
          API Hackathon — Round 2. It is not owned, operated, endorsed, or sponsored by
          CoinMarketCap. Practice trading uses simulated funds only.
        </p>
      </section>
    </div>
  );
}
