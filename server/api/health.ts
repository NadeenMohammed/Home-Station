import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { ok, sendJson } from './_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok(res, { status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = rawMsg.replace(/mysql:\/\/[^\s]+/gi, 'mysql://***');
    const code = (err as { code?: string })?.code || null;
    return sendJson(res, 500, {
      status: 'error',
      database: 'disconnected',
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      errorCode: code,
      detail: safeMsg.slice(0, 300),
    });
  }
}
