import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import { prisma } from '../../_lib/prisma.js';
import { ok, badRequest, unauthorized, methodNotAllowed, serverError } from '../../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  try {
    const obj = req.body?.obj;
    const receivedHmac =
      (typeof req.query.hmac === 'string' && req.query.hmac) ||
      (typeof req.body?.hmac === 'string' && req.body.hmac) ||
      '';

    if (!obj || !receivedHmac) {
      return badRequest(res, 'Missing Paymob transaction payload or HMAC');
    }

    const secretRow = await prisma.storeSetting.findUnique({
      where: { key: 'paymob_hmac_secret' },
    });
    const hmacSecret = secretRow?.value || process.env.PAYMOB_HMAC_SECRET || '';
    if (!hmacSecret) {
      return res.status(503).json({ error: 'Paymob HMAC secret is not configured' });
    }

    // Paymob documented HMAC field concatenation order
    const concatenated = [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured,
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      obj.order?.id,
      obj.owner,
      obj.pending,
      obj.source_data?.pan,
      obj.source_data?.sub_type,
      obj.source_data?.type,
      obj.success,
    ]
      .map((v) => String(v ?? ''))
      .join('');

    const expectedHmac = crypto
      .createHmac('sha512', hmacSecret)
      .update(concatenated)
      .digest('hex');

    if (expectedHmac.toLowerCase() !== receivedHmac.toLowerCase()) {
      return unauthorized(res, 'Invalid Paymob HMAC signature');
    }

    const merchantOrderId = String(obj.order?.merchant_order_id || '');
    const order = merchantOrderId
      ? await prisma.order.findUnique({ where: { orderNumber: merchantOrderId } })
      : null;

    if (!order) return badRequest(res, 'Matching order not found');

    const isSuccess = obj.success === true || obj.success === 'true';
    const nextPaymentStatus = isSuccess ? 'PAID' : 'FAILED';

    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: nextPaymentStatus },
      }),
      prisma.payment.create({
        data: {
          orderId: order.id,
          method: 'PAYMOB',
          amount: Number(obj.amount_cents || 0) / 100,
          currency: String(obj.currency || 'EGP'),
          status: nextPaymentStatus,
          transactionId: String(obj.id),
          gatewayPayload: JSON.stringify(obj),
          paidAt: isSuccess ? new Date() : null,
        },
      }),
    ]);

    return ok(res, { verified: true, paymentStatus: nextPaymentStatus });
  } catch (err) {
    return serverError(res, err);
  }
}
