import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { createPaymobIntention, loadPaymobConfig } from '../../_lib/paymob.js';
import { ok, badRequest, methodNotAllowed, serverError } from '../../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  try {
    const orderNumber = typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim() : '';
    const preferredMethod = req.body?.preferredMethod === 'WALLET' ? 'WALLET' : 'CARD';
    if (!orderNumber) return badRequest(res, 'orderNumber is required');

    const cfg = await loadPaymobConfig();
    if (!cfg.ready) {
      return res.status(503).json({
        error: 'Paymob online payment is not activated yet. Configure valid credentials first.',
        missingFields: cfg.missingFields,
      });
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order) return badRequest(res, 'Order not found');
    if (order.paymentStatus === 'PAID') {
      return badRequest(res, 'This order has already been paid');
    }

    const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'homestation-wine.vercel.app';
    const origin = process.env.SITE_URL || `${proto}://${host}`;

    const intention = await createPaymobIntention({
      orderNumber: order.orderNumber,
      totalEgp: Number(order.total),
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      city: order.city,
      governorate: order.governorate,
      detailedAddress: order.detailedAddress,
      items: order.items.map((it) => ({
        name: it.productName,
        unitPrice: Number(it.unitPrice),
        quantity: it.quantity,
      })),
      origin,
      preferredMethod,
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'PAYMOB',
        amount: order.total,
        currency: 'EGP',
        status: 'PENDING_PAYMENT',
        transactionId: String(intention.intentionId),
        metadata: JSON.stringify({
          environment: cfg.environment,
          preferredMethod,
          amountCents: intention.amountCents,
        }),
      },
    });

    return ok(res, {
      checkoutUrl: intention.checkoutUrl,
      intentionId: intention.intentionId,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
