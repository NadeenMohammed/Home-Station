import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const idParam = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!idParam) return badRequest(res, 'Order ID or order number is required');

  if (req.method === 'GET') {
    try {
      const numericId = Number(idParam);
      const where =
        Number.isInteger(numericId) && numericId > 0
          ? { id: numericId }
          : { orderNumber: idParam.trim() };

      const order = await prisma.order.findFirst({
        where,
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
          payments: true,
        },
      });

      if (!order) return notFound(res, 'Order not found');

      // If looking up by numeric ID, verify ownership or staff role
      if (Number.isInteger(numericId)) {
        const user = await getAuthUser(req);
        const isStaff = user && hasRole(user.role, ['ADMIN', 'ORDER_MANAGER', 'INVENTORY_MANAGER']);
        const isOwner = user && order.userId === user.id;
        if (!isStaff && !isOwner) {
          // Allow orderNumber lookup publicly for Order Tracking / Confirmation, restrict numeric ID
          return unauthorized(res, 'Sign in to view this order');
        }
      }

      return ok(res, { order });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'PATCH') {
    try {
      const user = await getAuthUser(req);
      if (!user) return unauthorized(res);
      if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

      const id = Number(idParam);
      if (!Number.isInteger(id)) return badRequest(res, 'Invalid order ID');

      const { customerName, customerPhone, governorate, city, detailedAddress, internalNotes } =
        req.body || {};

      const updated = await prisma.order.update({
        where: { id },
        data: {
          ...(customerName ? { customerName } : {}),
          ...(customerPhone ? { customerPhone } : {}),
          ...(governorate ? { governorate } : {}),
          ...(city ? { city } : {}),
          ...(detailedAddress ? { detailedAddress } : {}),
          ...(internalNotes !== undefined ? { internalNotes } : {}),
        },
        include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
      });

      await logAdminActivity(req, user.id, 'UPDATE_ORDER_DETAILS', 'ORDER', id);
      return ok(res, { order: updated });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'PATCH']);
}
