import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuthUser, hasRole } from '../../_lib/auth.js';
import { loadPaymobConfig } from '../../_lib/paymob.js';
import { ok, unauthorized, forbidden, methodNotAllowed, serverError } from '../../_lib/http.js';

type ConfigCheckStatus =
  | 'missing_credentials'
  | 'invalid_credentials'
  | 'network_error'
  | 'validated';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

    const cfg = await loadPaymobConfig();

    let status: ConfigCheckStatus = 'missing_credentials';
    let apiReachable = false;
    let apiMessage = '';

    if (cfg.missingFields.length > 0 && !cfg.apiKey && !cfg.secretKey) {
      status = 'missing_credentials';
      apiMessage = `Missing Paymob credentials: ${cfg.missingFields.join(', ')}`;
    } else if (cfg.apiKey) {
      try {
        const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ api_key: cfg.apiKey }),
        });
        if (authRes.ok) {
          apiReachable = true;
          status = cfg.missingFields.length === 0 ? 'validated' : 'missing_credentials';
          apiMessage =
            cfg.missingFields.length === 0
              ? 'Connected to Paymob Egypt (accept.paymob.com)'
              : `Paymob API reachable, but missing required fields: ${cfg.missingFields.join(', ')}`;
        } else if (authRes.status === 401 || authRes.status === 403) {
          status = 'invalid_credentials';
          apiMessage = `Invalid Paymob API Key (HTTP ${authRes.status})`;
        } else {
          status = 'network_error';
          apiMessage = `Paymob auth check returned HTTP ${authRes.status}`;
        }
      } catch (e) {
        status = 'network_error';
        apiMessage = e instanceof Error ? e.message : 'Network check failed';
      }
    } else if (cfg.secretKey) {
      try {
        const checkRes = await fetch('https://accept.paymob.com/v1/intention/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Token ${cfg.secretKey}`,
          },
          body: JSON.stringify({}),
        });
        if (checkRes.status === 401 || checkRes.status === 403) {
          status = 'invalid_credentials';
          apiMessage = `Invalid Paymob Secret Key (HTTP ${checkRes.status})`;
        } else if (checkRes.status === 400 || checkRes.status === 422 || checkRes.ok) {
          apiReachable = true;
          status = cfg.missingFields.length === 0 ? 'validated' : 'missing_credentials';
          apiMessage =
            cfg.missingFields.length === 0
              ? 'Connected to Paymob Egypt Intention API (Secret Key authenticated)'
              : `Secret Key authenticated, but missing required fields: ${cfg.missingFields.join(', ')}`;
        } else {
          status = 'network_error';
          apiMessage = `Paymob Intention API returned HTTP ${checkRes.status}`;
        }
      } catch (e) {
        status = 'network_error';
        apiMessage = e instanceof Error ? e.message : 'Network check failed';
      }
    } else {
      status = 'missing_credentials';
      apiMessage = `Missing Paymob credentials: ${cfg.missingFields.join(', ')}`;
    }

    return ok(res, {
      status,
      enabled: cfg.enabled,
      ready: cfg.ready && apiReachable,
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
