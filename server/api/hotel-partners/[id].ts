import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, notFound, methodNotAllowed, serverError } from '../_lib/http.js';
import { hotelPartnerSchema } from './index.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const idParam = String(req.query.id || '').trim();
  if (!idParam) return badRequest(res, 'Partner ID or slug is required');

  const numericId = Number(idParam);
  const isNumeric = Number.isInteger(numericId) && numericId > 0;

  if (req.method === 'GET') {
    try {
      const partner = isNumeric
        ? await prisma.hotelPartner.findUnique({ where: { id: numericId } })
        : await prisma.hotelPartner.findUnique({ where: { slug: idParam } });

      if (!partner) return notFound(res, 'Hotel partner not found');

      if (!partner.isActive) {
        const user = await getAuthUser(req);
        if (!user || !hasRole(user.role, ['ADMIN'])) {
          return notFound(res, 'Hotel partner not found');
        }
      }

      return ok(res, { partner });
    } catch (err) {
      return serverError(res, err);
    }
  }

  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

  if (!isNumeric) {
    return badRequest(res, 'Numeric partner ID is required for updates');
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    try {
      const existing = await prisma.hotelPartner.findUnique({ where: { id: numericId } });
      if (!existing) return notFound(res, 'Hotel partner not found');

      const partialSchema = hotelPartnerSchema.partial();
      const parsed = partialSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(res, parsed.error.issues[0]?.message || 'Invalid hotel partner data');
      }

      const d = parsed.data;
      const partner = await prisma.hotelPartner.update({
        where: { id: numericId },
        data: {
          ...(d.name !== undefined ? { name: d.name } : {}),
          ...(d.imageUrl !== undefined ? { imageUrl: d.imageUrl } : {}),
          ...(d.location !== undefined ? { location: d.location || null } : {}),
          ...(d.description !== undefined ? { description: d.description || null } : {}),
          ...(d.websiteUrl !== undefined ? { websiteUrl: d.websiteUrl || null } : {}),
          ...(d.displayOrder !== undefined ? { displayOrder: d.displayOrder } : {}),
          ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        },
      });

      await logAdminActivity(req, user.id, 'UPDATE_HOTEL_PARTNER', 'HOTEL_PARTNER', partner.id, partner.name);
      return ok(res, { partner });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const existing = await prisma.hotelPartner.findUnique({ where: { id: numericId } });
      if (!existing) return notFound(res, 'Hotel partner not found');

      await prisma.hotelPartner.delete({ where: { id: numericId } });
      await logAdminActivity(req, user.id, 'DELETE_HOTEL_PARTNER', 'HOTEL_PARTNER', numericId, existing.name);
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
}
