import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, created, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';
import { couponInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
      return ok(res, { coupons });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const parsed = couponInputSchema.safeParse(req.body);
      if (!parsed.success) return badRequest(res, 'Invalid coupon data', parsed.error.flatten());
      const d = parsed.data;

      const existing = await prisma.coupon.findUnique({ where: { code: d.code } });
      if (existing) return badRequest(res, 'Coupon code already exists');

      const coupon = await prisma.coupon.create({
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
      await logAdminActivity(req, user.id, 'CREATE_COUPON', 'COUPON', coupon.id, coupon.code);
      return created(res, { coupon });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
