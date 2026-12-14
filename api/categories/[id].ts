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
import { categoryInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id);
  if (!Number.isInteger(id)) return badRequest(res, 'Invalid category ID');

  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

  if (req.method === 'PUT') {
    try {
      const existing = await prisma.category.findUnique({ where: { id } });
      if (!existing) return notFound(res, 'Category not found');

      const parsed = categoryInputSchema.safeParse(req.body);
      if (!parsed.success) return badRequest(res, 'Invalid category payload', parsed.error.flatten());
      const d = parsed.data;

      const updated = await prisma.$transaction(async (tx) => {
        await tx.category.update({
          where: { id },
          data: {
            slug: d.slug,
            parentId: d.parentId || null,
            imageUrl: d.imageUrl || null,
            sortOrder: d.sortOrder,
            isActive: d.isActive,
          },
        });

        await tx.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: id, locale: 'en' } },
          update: { name: d.nameEn, description: d.descriptionEn || null },
          create: { categoryId: id, locale: 'en', name: d.nameEn, description: d.descriptionEn || null },
        });
        await tx.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: id, locale: 'ar' } },
          update: { name: d.nameAr, description: d.descriptionAr || null },
          create: { categoryId: id, locale: 'ar', name: d.nameAr, description: d.descriptionAr || null },
        });

        return tx.category.findUnique({ where: { id }, include: { translations: true } });
      });

      await logAdminActivity(req, user.id, 'UPDATE_CATEGORY', 'CATEGORY', id, d.slug);
      return ok(res, { category: updated });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const productCount = await prisma.product.count({
        where: { OR: [{ categoryId: id }, { subcategoryId: id }] },
      });
      if (productCount > 0) {
        return badRequest(res, 'Cannot delete category with assigned products. Reassign or archive products first.');
      }
      await prisma.category.delete({ where: { id } });
      await logAdminActivity(req, user.id, 'DELETE_CATEGORY', 'CATEGORY', id);
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['PUT', 'DELETE']);
}
