import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { loadPaymobConfig, verifyPaymobHmac } from '../../_lib/paymob.js';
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
      (typeof req.headers['x-hmac'] === 'string' && req.headers['x-hmac']) ||
      '';

    if (!obj || !receivedHmac) {
      console.warn('[Paymob Webhook] Missing transaction payload or HMAC');
      return badRequest(res, 'Missing Paymob transaction payload or HMAC');
    }

    const cfg = await loadPaymobConfig();
    if (!cfg.hmacSecret) {
      console.warn('[Paymob Webhook] HMAC secret is not configured');
      return res.status(503).json({ error: 'Paymob HMAC secret is not configured' });
    }

    const isValidHmac = verifyPaymobHmac(obj, receivedHmac, cfg.hmacSecret);
    if (!isValidHmac) {
      console.warn('[Paymob Webhook] Invalid HMAC signature for transaction:', obj?.id);
      return unauthorized(res, 'Invalid Paymob HMAC signature');
    }

    const merchantOrderId = String(
      obj.order?.merchant_order_id ||
        obj.payment_key_claims?.extra?.orderNumber ||
        obj.special_reference ||
        ''
    ).trim();

    const order = merchantOrderId
      ? await prisma.order.findUnique({ where: { orderNumber: merchantOrderId } })
      : null;

    if (!order) {
      console.warn('[Paymob Webhook] Matching order not found:', merchantOrderId);
      return badRequest(res, 'Matching order not found');
    }

    // Verify currency & amount match DB order
    const callbackCurrency = String(obj.currency || '').toUpperCase();
    const expectedCents = Math.round(Number(order.total) * 100);
    const receivedCents = Number(obj.amount_cents || 0);

    if (callbackCurrency !== 'EGP' || expectedCents !== receivedCents) {
      console.warn('[Paymob Webhook] Amount/currency mismatch:', {
        orderNumber: order.orderNumber,
        expectedCents,
        receivedCents,
        callbackCurrency,
      });
      return badRequest(res, 'Transaction amount or currency mismatch');
    }

    const isSuccess = obj.success === true || obj.success === 'true';
    const isPending = obj.pending === true || obj.pending === 'true';
    const isVoidedOrCancelled = obj.is_voided === true || obj.is_refunded === true;

    const nextPaymentStatus = isSuccess
      ? 'PAID'
      : isVoidedOrCancelled
        ? 'CANCELLED'
        : isPending
          ? 'PENDING_PAYMENT'
          : 'FAILED';

    const txId = String(obj.id);

    // Idempotency check: prevent duplicate webhook processing
    const existingTx = await prisma.payment.findFirst({
      where: {
        orderId: order.id,
        transactionId: txId,
        status: nextPaymentStatus,
      },
    });

    if (existingTx) {
      return ok(res, { verified: true, duplicate: true, paymentStatus: order.paymentStatus });
    }

    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: nextPaymentStatus,
          ...(nextPaymentStatus === 'PAID' && order.status === 'PENDING'
            ? { status: 'CONFIRMED' }
            : {}),
        },
      }),
      prisma.payment.create({
        data: {
          orderId: order.id,
          method: 'PAYMOB',
          amount: receivedCents / 100,
          currency: callbackCurrency,
          status: nextPaymentStatus,
          transactionId: txId,
          metadata: JSON.stringify({
            id: obj.id,
            success: obj.success,
            pending: obj.pending,
            sourceType: obj.source_data?.type,
            subType: obj.source_data?.sub_type,
            pan: obj.source_data?.pan,
            orderId: obj.order?.id,
          }),
        },
      }),
      prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: nextPaymentStatus === 'PAID' && order.status === 'PENDING' ? 'CONFIRMED' : order.status,
          note: `Paymob webhook verified (${nextPaymentStatus}, Tx #${txId})`,
        },
      }),
    ]);

    return ok(res, { verified: true, paymentStatus: nextPaymentStatus });
  } catch (err) {
    return serverError(res, err);
  }
}
