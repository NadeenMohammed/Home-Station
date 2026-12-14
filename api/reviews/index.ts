import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, created, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';
import { reviewInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const user = await getAuthUser(req);
      const isAdmin = user && hasRole(user.role, ['ADMIN']);
      const productId = req.query.productId ? Number(req.query.productId) : undefined;

      const reviews = await prisma.review.findMany({
        where: {
          ...(productId ? { productId } : {}),
          ...(!isAdmin ? { status: 'APPROVED' } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          product: { include: { translations: true } },
        },
      });
      return ok(res, { reviews });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const user = await getAuthUser(req);
      const parsed = reviewInputSchema.safeParse(req.body);
      if (!parsed.success) return badRequest(res, 'Invalid review data', parsed.error.flatten());

      const review = await prisma.review.create({
        data: {
          productId: parsed.data.productId,
          userId: user?.id ?? null,
          authorName: parsed.data.authorName.trim(),
          rating: parsed.data.rating,
          comment: parsed.data.comment.trim(),
          status: 'PENDING',
        },
      });
      return created(res, { review });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'PATCH' || req.method === 'DELETE') {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

    const id = Number(req.body?.id || req.query.id);
    if (!Number.isInteger(id)) return badRequest(res, 'Valid review ID is required');

    if (req.method === 'DELETE') {
      await prisma.review.delete({ where: { id } });
      await logAdminActivity(req, user.id, 'DELETE_REVIEW', 'REVIEW', id);
      return ok(res, { deleted: true });
    }

    const status = req.body?.status;
    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
      return badRequest(res, 'Invalid review status');
    }

    const updated = await prisma.review.update({ where: { id }, data: { status } });

    // Recalculate product rating
    const approved = await prisma.review.findMany({
      where: { productId: updated.productId, status: 'APPROVED' },
    });
    const avg = approved.length
      ? approved.reduce((s, r) => s + r.rating, 0) / approved.length
      : 5;
    await prisma.product.update({
      where: { id: updated.productId },
      data: { ratingAvg: Number(avg.toFixed(2)), reviewCount: approved.length },
    });

    await logAdminActivity(req, user.id, 'MODERATE_REVIEW', 'REVIEW', id, status);
    return ok(res, { review: updated });
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
}
