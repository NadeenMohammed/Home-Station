import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { ok, badRequest, methodNotAllowed, serverError } from '../../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  try {
    const orderNumber = typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim() : '';
    if (!orderNumber) return badRequest(res, 'orderNumber is required');

    const [order, settingsRows] = await Promise.all([
      prisma.order.findUnique({ where: { orderNumber } }),
      prisma.storeSetting.findMany({
        where: {
          key: {
            in: [
              'paymob_enabled',
              'paymob_api_key',
              'paymob_integration_id',
              'paymob_iframe_id',
              'paymob_hmac_secret',
            ],
          },
        },
      }),
    ]);

    if (!order) return badRequest(res, 'Order not found');

    const s: Record<string, string> = {};
    for (const r of settingsRows) s[r.key] = r.value;

    const apiKey = s.paymob_api_key || process.env.PAYMOB_API_KEY || '';
    const integrationId = s.paymob_integration_id || process.env.PAYMOB_INTEGRATION_ID || '';
    const iframeId = s.paymob_iframe_id || process.env.PAYMOB_IFRAME_ID || '';
    const hmacSecret = s.paymob_hmac_secret || process.env.PAYMOB_HMAC_SECRET || '';

    if (s.paymob_enabled !== 'true' || !apiKey || !integrationId || !iframeId || !hmacSecret) {
      return res.status(503).json({
        error: 'Paymob online payment is not activated yet. Configure valid credentials first.',
      });
    }

    const amountCents = Math.round(Number(order.total) * 100);

    // Step 1: Paymob Auth Token
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!authRes.ok) throw new Error('Paymob authentication failed');
    const authData = (await authRes.json()) as { token: string };

    // Step 2: Register Order
    const regRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authData.token,
        delivery_needed: false,
        amount_cents: amountCents,
        currency: 'EGP',
        merchant_order_id: order.orderNumber,
        items: [],
      }),
    });
    if (!regRes.ok) throw new Error('Paymob order registration failed');
    const regData = (await regRes.json()) as { id: number };

    // Step 3: Payment Key
    const nameParts = order.customerName.trim().split(/\s+/);
    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authData.token,
        amount_cents: amountCents,
        expiration: 3600,
        order_id: regData.id,
        currency: 'EGP',
        integration_id: Number(integrationId),
        billing_data: {
          first_name: nameParts[0] || 'Customer',
          last_name: nameParts.slice(1).join(' ') || 'HomeStation',
          email: order.customerEmail || 'orders@homestation-eg.com',
          phone_number: order.customerPhone,
          city: order.city,
          state: order.governorate,
          street: order.detailedAddress,
          country: 'EG',
          apartment: 'NA',
          floor: 'NA',
          building: 'NA',
        },
      }),
    });
    if (!keyRes.ok) throw new Error('Paymob payment key generation failed');
    const keyData = (await keyRes.json()) as { token: string };

    await prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'PAYMOB',
        amount: order.total,
        currency: 'EGP',
        status: 'PENDING',
        transactionId: String(regData.id),
      },
    });

    const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${keyData.token}`;
    return ok(res, { iframeUrl, paymobOrderId: regData.id });
  } catch (err) {
    return serverError(res, err);
  }
}
