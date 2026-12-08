import { createApp } from './app.js';
import { cmcConfig } from './config/cmc.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      env: env.NODE_ENV,
      cmcMode: cmcConfig.useKeyless ? 'keyless-public-api' : 'authenticated-pro-api',
      mlServiceUrl: env.ML_SERVICE_URL,
      aiConfigured: Boolean(env.GEMINI_API_KEY),
    },
    'CoinPulse backend listening'
  );
});
