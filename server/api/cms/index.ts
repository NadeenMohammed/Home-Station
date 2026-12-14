import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const [banners, sections, settingsRows, shippingZones] = await Promise.all([
        prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.homepageSection.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.storeSetting.findMany(),
        prisma.shippingZone.findMany({ where: { isActive: true } }),
      ]);

      const settings: Record<string, string> = {};
      for (const row of settingsRows) settings[row.key] = row.value;

      return ok(res, { banners, sections, settings, shippingZones });
    } catch (err) {
      return serverError(res, err);
    }
  }

  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

  if (req.method === 'PUT') {
    try {
      const { type } = req.body || {};

      if (type === 'settings' && req.body.settings && typeof req.body.settings === 'object') {
        for (const [key, value] of Object.entries(req.body.settings as Record<string, string>)) {
          await prisma.storeSetting.upsert({
            where: { key },
            update: { value: String(value) },
            create: { key, value: String(value) },
          });
        }
        await logAdminActivity(req, user.id, 'UPDATE_SETTINGS', 'SETTINGS');
        return ok(res, { success: true });
      }

      if (type === 'section' && req.body.key) {
        const s = req.body;
        const section = await prisma.homepageSection.upsert({
          where: { key: s.key },
          update: {
            titleEn: s.titleEn ?? null,
            titleAr: s.titleAr ?? null,
            contentEn: s.contentEn ?? null,
            contentAr: s.contentAr ?? null,
            isVisible: s.isVisible ?? true,
          },
          create: {
            key: s.key,
            titleEn: s.titleEn ?? null,
            titleAr: s.titleAr ?? null,
            contentEn: s.contentEn ?? null,
            contentAr: s.contentAr ?? null,
            isVisible: s.isVisible ?? true,
          },
        });
        await logAdminActivity(req, user.id, 'UPDATE_SECTION', 'CMS', s.key);
        return ok(res, { section });
      }

      if (type === 'banner') {
        const b = req.body;
        if (!b.titleEn || !b.titleAr || !b.imageUrl || !b.placement) {
          return badRequest(res, 'Banner placement, titles, and imageUrl are required');
        }
        const banner = b.id
          ? await prisma.banner.update({
              where: { id: Number(b.id) },
              data: {
                placement: b.placement,
                titleEn: b.titleEn,
                titleAr: b.titleAr,
                subtitleEn: b.subtitleEn || null,
                subtitleAr: b.subtitleAr || null,
                ctaTextEn: b.ctaTextEn || null,
                ctaTextAr: b.ctaTextAr || null,
                ctaLink: b.ctaLink || null,
                imageUrl: b.imageUrl,
                sortOrder: Number(b.sortOrder || 0),
                isActive: b.isActive ?? true,
              },
            })
          : await prisma.banner.create({
              data: {
                placement: b.placement,
                titleEn: b.titleEn,
                titleAr: b.titleAr,
                subtitleEn: b.subtitleEn || null,
                subtitleAr: b.subtitleAr || null,
                ctaTextEn: b.ctaTextEn || null,
                ctaTextAr: b.ctaTextAr || null,
                ctaLink: b.ctaLink || null,
                imageUrl: b.imageUrl,
                sortOrder: Number(b.sortOrder || 0),
                isActive: b.isActive ?? true,
              },
            });
        await logAdminActivity(req, user.id, 'UPSERT_BANNER', 'BANNER', banner.id);
        return ok(res, { banner });
      }

      return badRequest(res, 'Unsupported CMS update type');
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    const id = Number(req.query.bannerId || req.body?.id);
    if (!Number.isInteger(id)) return badRequest(res, 'Valid banner ID required');
    await prisma.banner.delete({ where: { id } });
    await logAdminActivity(req, user.id, 'DELETE_BANNER', 'BANNER', id);
    return ok(res, { deleted: true });
  }

  return methodNotAllowed(res, ['GET', 'PUT', 'DELETE']);
}
