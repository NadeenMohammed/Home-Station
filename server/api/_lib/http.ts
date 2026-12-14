import type { VercelRequest, VercelResponse } from '@vercel/node';

export function setSecurityHeaders(res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function sendJson(res: VercelResponse, status: number, data: unknown) {
  setSecurityHeaders(res);
  res.status(status).json(data);
}

export function ok(res: VercelResponse, data: unknown) {
  return sendJson(res, 200, data);
}

export function created(res: VercelResponse, data: unknown) {
  return sendJson(res, 201, data);
}

export function badRequest(res: VercelResponse, message: string, details?: unknown) {
  return sendJson(res, 400, { error: message, details });
}

export function unauthorized(res: VercelResponse, message = 'Authentication required') {
  return sendJson(res, 401, { error: message });
}

export function forbidden(res: VercelResponse, message = 'Insufficient permissions') {
  return sendJson(res, 403, { error: message });
}

export function notFound(res: VercelResponse, message = 'Resource not found') {
  return sendJson(res, 404, { error: message });
}

export function methodNotAllowed(res: VercelResponse, allowed: string[]) {
  res.setHeader('Allow', allowed.join(', '));
  return sendJson(res, 405, { error: `Method not allowed. Use: ${allowed.join(', ')}` });
}

export function serverError(res: VercelResponse, err: unknown) {
  console.error('[API Error]', err);
  const message =
    process.env.NODE_ENV === 'development' && err instanceof Error
      ? err.message
      : 'Internal server error';
  return sendJson(res, 500, { error: message });
}

// Simple sliding-window in-memory rate limiter per serverless instance
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  req: VercelRequest,
  keyPrefix: string,
  maxRequests = 30,
  windowMs = 60_000
): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : 'local';
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (Array.isArray(forwarded)) return forwarded[0] || 'unknown';
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}
