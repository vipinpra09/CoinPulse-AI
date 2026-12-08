import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const localEnvPath = path.resolve(__dirname, '../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config({ path: localEnvPath, override: false });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  CMC_API_KEY: z.string().optional().default(''),
  CMC_BASE_URL: z.string().url().default('https://pro-api.coinmarketcap.com'),
  CMC_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  CMC_CACHE_TTL_SECONDS: z.coerce.number().int().nonnegative().default(120),
  CMC_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),

  ML_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  ML_SERVICE_SECRET: z.string().default('dev-internal-ml-secret'),
  ML_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),

  DATABASE_URL: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
