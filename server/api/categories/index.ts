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
import { categoryInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const includeInactive = req.query.includeInactive === 'true';
      let onlyActive = true;
      if (includeInactive) {
        const user = await getAuthUser(req);
        if (user && hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER'])) {
          onlyActive = false;
        }
      }

      const categories = await prisma.category.findMany({
        where: {
          parentId: null,
          ...(onlyActive ? { isActive: true } : {}),
        },
        orderBy: { sortOrder: 'asc' },
        include: {
          translations: true,
          _count: { select: { products: { where: { status: 'PUBLISHED' } } } },
          children: {
            where: onlyActive ? { isActive: true } : undefined,
            orderBy: { sortOrder: 'asc' },
            include: {
              translations: true,
              _count: { select: { subProducts: { where: { status: 'PUBLISHED' } } } },
            },
          },
        },
      });

      return ok(res, { categories });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const user = await getAuthUser(req);
      if (!user) return unauthorized(res);
      if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

      const parsed = categoryInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(res, 'Invalid category data', parsed.error.flatten());
      }
      const d = parsed.data;

      const existing = await prisma.category.findUnique({ where: { slug: d.slug } });
      if (existing) return badRequest(res, 'Category slug already exists');

      const category = await prisma.category.create({
        data: {
          slug: d.slug,
          parentId: d.parentId || null,
          imageUrl: d.imageUrl || null,
          sortOrder: d.sortOrder,
          isActive: d.isActive,
          translations: {
            create: [
              { locale: 'en', name: d.nameEn, description: d.descriptionEn || null },
              { locale: 'ar', name: d.nameAr, description: d.descriptionAr || null },
            ],
          },
        },
        include: { translations: true },
      });

      await logAdminActivity(req, user.id, 'CREATE_CATEGORY', 'CATEGORY', category.id, d.slug);
      return created(res, { category });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
