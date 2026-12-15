import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../../_lib/auth.js';
import { sendOrderStatusEmail, type OrderEmailPayload } from '../../_lib/email.js';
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

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) return notFound(res, 'Order not found');

    const ops: Prisma.PrismaPromise<unknown>[] = [];
    const shouldDeduct = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(status) && !existing.stockDeducted;
    const shouldRestore = ['CANCELLED', 'REFUNDED'].includes(status) && existing.stockDeducted;

    if (shouldDeduct || shouldRestore) {
      const variantIds = existing.items.map((i) => i.variantId).filter((v): v is number => Boolean(v));
      const variants = variantIds.length
        ? await prisma.productVariant.findMany({
            where: { id: { in: variantIds } },
            include: { inventory: true },
          })
        : [];
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      for (const item of existing.items) {
        if (!item.variantId) continue;
        const variant = variantMap.get(item.variantId);
        if (!variant) {
          if (shouldDeduct) return badRequest(res, `Variant not found for SKU ${item.sku}`);
          continue;
        }
        if (shouldDeduct && variant.stockQuantity < item.quantity) {
          return badRequest(res, `Insufficient stock for ${item.productName} (${item.sku})`);
        }
        const prevQty = variant.stockQuantity;
        const newQty = shouldDeduct ? prevQty - item.quantity : prevQty + item.quantity;

        ops.push(
          prisma.productVariant.update({
            where: { id: variant.id },
            data: { stockQuantity: newQty },
          })
        );
        if (variant.inventory) {
          ops.push(
            prisma.inventory.update({
              where: { id: variant.inventory.id },
              data: { quantityOnHand: newQty },
            }),
            prisma.inventoryMovement.create({
              data: {
                inventoryId: variant.inventory.id,
                changeAmount: shouldDeduct ? -item.quantity : item.quantity,
                previousQty: prevQty,
                newQty,
                reason: shouldDeduct ? 'ORDER_DEDUCTION' : 'ORDER_CANCEL_RESTORE',
                referenceType: 'ORDER',
                referenceId: existing.orderNumber,
                note: shouldDeduct
                  ? `Deducted for order ${existing.orderNumber}`
                  : `Restored from cancelled/refunded order ${existing.orderNumber}`,
                actorUserId: user.id,
              },
            })
          );
        }
      }
    }

    ops.push(
      prisma.order.update({
        where: { id },
        data: {
          status,
          ...(shouldDeduct ? { stockDeducted: true } : {}),
          ...(shouldRestore ? { stockDeducted: false } : {}),
          ...(internalNotes !== undefined ? { internalNotes } : {}),
          ...(paymentStatus ? { paymentStatus } : {}),
        },
      }),
      prisma.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: existing.status,
          toStatus: status,
          note: note || `Status changed from ${existing.status} to ${status}`,
          changedById: user.id,
        },
      })
    );

    await prisma.$transaction(ops);

    const updated = await prisma.order.findUnique({
      where: { id },
      include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
    });

    await logAdminActivity(
      req,
      user.id,
      'UPDATE_ORDER_STATUS',
      'ORDER',
      id,
      `${existing.status} -> ${status}`
    );

    if (updated && existing.status !== status) {
      try {
        await sendOrderStatusEmail(updated as OrderEmailPayload);
      } catch (emailErr) {
        console.error('[Order Status Email Error]', emailErr);
      }
    }

    return ok(res, { order: updated });
  } catch (err) {
    if (err instanceof Error) return badRequest(res, err.message);
    return serverError(res, err);
  }
}
