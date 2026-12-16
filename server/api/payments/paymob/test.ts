import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuthUser, hasRole } from '../../_lib/auth.js';
import { loadPaymobConfig } from '../../_lib/paymob.js';
import { ok, unauthorized, forbidden, methodNotAllowed, serverError } from '../../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

    const cfg = await loadPaymobConfig();

    // If secretKey is present, verify token format / API reachability without creating an order
    let apiReachable = false;
    let apiMessage = '';

    if (cfg.apiKey) {
      try {
        const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ api_key: cfg.apiKey }),
        });
        apiReachable = authRes.ok;
        apiMessage = authRes.ok
          ? 'Connected to Paymob Egypt (accept.paymob.com)'
          : `Paymob auth check returned HTTP ${authRes.status}`;
      } catch (e: any) {
        apiMessage = e?.message || 'Network check failed';
      }
    } else if (cfg.secretKey) {
      apiMessage = 'Secret Key configured (add PAYMOB_API_KEY to run live token ping)';
    } else {
      apiMessage = 'Missing Paymob credentials';
    }

    return ok(res, {
      enabled: cfg.enabled,
      ready: cfg.ready,
      environment: cfg.environment,
      cardEnabled: cfg.cardEnabled,
      walletEnabled: cfg.walletEnabled,
      missingFields: cfg.missingFields,
      apiReachable,
      apiMessage,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
