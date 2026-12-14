import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';
import { couponInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

  const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id);
  if (!Number.isInteger(id)) return badRequest(res, 'Invalid coupon ID');

  if (req.method === 'PUT') {
    try {
      const parsed = couponInputSchema.safeParse(req.body);
      if (!parsed.success) return badRequest(res, 'Invalid coupon data', parsed.error.flatten());
      const d = parsed.data;
      const coupon = await prisma.coupon.update({
        where: { id },
        data: {
          code: d.code,
          discountType: d.discountType,
          discountValue: d.discountValue,
          minOrderAmount: d.minOrderAmount ?? null,
          maxDiscount: d.maxDiscount ?? null,
          usageLimit: d.usageLimit ?? null,
          perUserLimit: d.perUserLimit ?? null,
          startsAt: d.startsAt ? new Date(d.startsAt) : null,
          expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
          isActive: d.isActive,
        },
      });
      await logAdminActivity(req, user.id, 'UPDATE_COUPON', 'COUPON', id, coupon.code);
      return ok(res, { coupon });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      await prisma.coupon.delete({ where: { id } });
      await logAdminActivity(req, user.id, 'DELETE_COUPON', 'COUPON', id);
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['PUT', 'DELETE']);
}
