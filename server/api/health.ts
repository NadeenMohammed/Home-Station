import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from './_lib/prisma.js';
import { ok, serverError } from './_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok(res, { status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    return serverError(res, err);
  }
}
