import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  methodNotAllowed,
  serverError,
} from '../_lib/http.js';
import { facebookReviewImportSchema, reviewInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const user = await getAuthUser(req);
      const isAdmin = user && hasRole(user.role, ['ADMIN']);
      const productId = req.query.productId ? Number(req.query.productId) : undefined;
      const homeOnly = req.query.home === 'true';

      const reviews = await prisma.review.findMany({
        where: {
          ...(productId ? { productId } : {}),
          ...(homeOnly ? { status: 'APPROVED', showOnHome: true } : {}),
          ...(!isAdmin && !homeOnly ? { status: 'APPROVED' } : {}),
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

      // Admin manual import of genuine Facebook customer reviews
      if (req.body?.source === 'FACEBOOK') {
        if (!user) return unauthorized(res);
        if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

        const parsed = facebookReviewImportSchema.safeParse(req.body);
        if (!parsed.success) return badRequest(res, 'Invalid Facebook review data', parsed.error.flatten());
        const d = parsed.data;

        const duplicate = await prisma.review.findFirst({
          where: {
            source: 'FACEBOOK',
            authorName: d.authorName.trim(),
            comment: d.comment.trim(),
          },
        });
        if (duplicate) {
          return badRequest(res, 'This Facebook review has already been imported');
        }

        const review = await prisma.review.create({
          data: {
            productId: d.productId || null,
            userId: null,
            authorName: d.authorName.trim(),
            rating: d.rating,
            comment: d.comment.trim(),
            source: 'FACEBOOK',
            sourceUrl: d.sourceUrl?.trim() || 'https://www.facebook.com/homestat1on/reviews',
            reviewDate: d.reviewDate?.trim() || null,
            showOnHome: d.showOnHome,
            status: d.status,
          },
          include: {
            product: { include: { translations: true } },
          },
        });

        await logAdminActivity(req, user.id, 'IMPORT_FACEBOOK_REVIEW', 'REVIEW', review.id, d.authorName);
        return created(res, { review });
      }

      const parsed = reviewInputSchema.safeParse(req.body);
      if (!parsed.success) return badRequest(res, 'Invalid review data', parsed.error.flatten());

      const review = await prisma.review.create({
        data: {
          productId: parsed.data.productId,
          userId: user?.id ?? null,
          authorName: parsed.data.authorName.trim(),
          rating: parsed.data.rating,
          comment: parsed.data.comment.trim(),
          source: 'STOREFRONT',
          showOnHome: false,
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

    const updateData: { status?: string; showOnHome?: boolean } = {};
    if (req.body?.status !== undefined) {
      if (!['APPROVED', 'REJECTED', 'PENDING'].includes(req.body.status)) {
        return badRequest(res, 'Invalid review status');
      }
      updateData.status = req.body.status;
    }
    if (typeof req.body?.showOnHome === 'boolean') {
      updateData.showOnHome = req.body.showOnHome;
    }

    if (Object.keys(updateData).length === 0) {
      return badRequest(res, 'No valid review update fields provided');
    }

    const updated = await prisma.review.update({ where: { id }, data: updateData });

    // Recalculate product rating only if tied to an individual product
    if (updated.productId !== null) {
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
    }

    await logAdminActivity(
      req,
      user.id,
      'MODERATE_REVIEW',
      'REVIEW',
      id,
      JSON.stringify(updateData)
    );
    return ok(res, { review: updated });
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
}
