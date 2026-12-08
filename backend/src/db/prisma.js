import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let prismaInstance = null;

export function getPrisma() {
  if (!env.DATABASE_URL) {
    return null;
  }
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

export async function checkDatabaseHealth() {
  const prisma = getPrisma();
  if (!prisma) {
    return { status: 'not_configured' };
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', provider: 'neon-postgresql' };
  } catch (err) {
    logger.warn({ err: err.message }, 'Neon PostgreSQL health check failed');
    return { status: 'unavailable', error: 'Database connection failed' };
  }
}
