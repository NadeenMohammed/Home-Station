import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../../_lib/auth.js';
import { deductOrderStockTx, restoreOrderStockTx } from '../../_lib/inventory.js';
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../../_lib/http.js';
import { updateOrderStatusSchema } from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'PATCH') return methodNotAllowed(res, ['PATCH']);

  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

    const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id);
    if (!Number.isInteger(id)) return badRequest(res, 'Invalid order ID');

    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Invalid status payload', parsed.error.flatten());
    }

    const { status, note, internalNotes, paymentStatus } = parsed.data;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return notFound(res, 'Order not found');

    const updated = await prisma.$transaction(async (tx) => {
      if (['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(status)) {
        await deductOrderStockTx(tx, id, user.id);
      } else if (['CANCELLED', 'REFUNDED'].includes(status)) {
        await restoreOrderStockTx(tx, id, user.id);
      }

      const order = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(internalNotes !== undefined ? { internalNotes } : {}),
          ...(paymentStatus ? { paymentStatus } : {}),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: existing.status,
          toStatus: status,
          note: note || `Status changed from ${existing.status} to ${status}`,
          changedById: user.id,
        },
      });

      return tx.order.findUnique({
        where: { id },
        include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
      });
    });

    await logAdminActivity(
      req,
      user.id,
      'UPDATE_ORDER_STATUS',
      'ORDER',
      id,
      `${existing.status} -> ${status}`
    );

    return ok(res, { order: updated });
  } catch (err) {
    if (err instanceof Error) return badRequest(res, err.message);
    return serverError(res, err);
  }
}
