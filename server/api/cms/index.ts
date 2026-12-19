import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { loadSmtpConfig, verifySmtpConnection } from '../_lib/email.js';
import { loadPaymobConfig } from '../_lib/paymob.js';
import { ok, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const [user, banners, sections, settingsRows, shippingZones, paymobCfg, smtpCfg] = await Promise.all([
        getAuthUser(req),
        prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.homepageSection.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.storeSetting.findMany(),
        prisma.shippingZone.findMany({ orderBy: { governorate: 'asc' } }),
        loadPaymobConfig(),
        loadSmtpConfig(),
      ]);

      const isAdmin = Boolean(user && hasRole(user.role, ['ADMIN']));
      const rawSettings: Record<string, string> = {};
      for (const row of settingsRows) rawSettings[row.key] = row.value;

      const SECRET_KEYS = new Set(['paymob_api_key', 'paymob_secret_key', 'paymob_hmac_secret', 'smtp_pass']);
      const settings: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawSettings)) {
        if (SECRET_KEYS.has(k)) continue;
        settings[k] = v;
      }
      settings.paymob_ready = paymobCfg.ready ? 'true' : 'false';
      settings.paymob_environment = paymobCfg.environment;
      settings.paymob_card_enabled = paymobCfg.cardEnabled ? 'true' : 'false';
      settings.paymob_wallet_enabled = paymobCfg.walletEnabled ? 'true' : 'false';

      if (isAdmin) {
        settings.paymob_has_api_key = paymobCfg.apiKey ? 'true' : 'false';
        settings.paymob_has_secret_key = paymobCfg.secretKey ? 'true' : 'false';
        settings.paymob_has_public_key = paymobCfg.publicKey ? 'true' : 'false';
        settings.paymob_has_hmac = paymobCfg.hmacSecret ? 'true' : 'false';
        settings.paymob_missing_fields = paymobCfg.missingFields.join(', ');
        settings.smtp_ready = smtpCfg.ready ? 'true' : 'false';
        settings.smtp_has_pass = smtpCfg.pass ? 'true' : 'false';
        settings.smtp_host = smtpCfg.host || rawSettings.smtp_host || 'smtp.gmail.com';
        settings.smtp_port = String(smtpCfg.port || rawSettings.smtp_port || '465');
        settings.smtp_user = smtpCfg.user || rawSettings.smtp_user || '';
        settings.smtp_from = smtpCfg.from || rawSettings.smtp_from || '';
      }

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

      if (type === 'test_smtp') {
        const result = await verifySmtpConnection();
        return ok(res, result);
      }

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

      if (type === 'instagram_gallery' && Array.isArray(req.body.items)) {
        const items = req.body.items as Array<{
          titleEn?: string;
          ctaLink?: string;
          imageUrl?: string;
        }>;
        const validItems = items
          .filter((it) => it && typeof it.imageUrl === 'string' && it.imageUrl.trim().length > 0)
          .slice(0, 8);

        await prisma.$transaction([
          prisma.banner.deleteMany({ where: { placement: 'INSTAGRAM' } }),
          ...(validItems.length > 0
            ? [
                prisma.banner.createMany({
                  data: validItems.map((it, idx) => ({
                    placement: 'INSTAGRAM',
                    titleEn: (it.titleEn || `Home Station ${idx + 1}`).trim(),
                    titleAr: (it.titleEn || `هوم ستيشن ${idx + 1}`).trim(),
                    ctaLink: (it.ctaLink || 'https://www.instagram.com/home.station23').trim(),
                    imageUrl: (it.imageUrl || '').trim(),
                    sortOrder: idx,
                    isActive: true,
                  })),
                }),
              ]
            : []),
        ]);

        await logAdminActivity(req, user.id, 'UPDATE_INSTAGRAM_GALLERY', 'BANNER', null, `${validItems.length} photos`);
        return ok(res, { success: true, count: validItems.length });
      }

      if (type === 'shipping_zone') {
        const z = req.body;
        const feeNum = Number(z.baseFee);
        if (!z.governorate || !Number.isFinite(feeNum) || feeNum < 0) {
          return badRequest(res, 'Governorate/location and non-negative baseFee are required');
        }
        const gov = String(z.governorate).trim();
        const zoneData = {
          nameEn: z.nameEn ? String(z.nameEn).trim() : gov,
          nameAr: z.nameAr ? String(z.nameAr).trim() : gov,
          governorate: gov,
          cities: z.cities ? String(z.cities).trim() : null,
          baseFee: feeNum,
          freeAbove: z.freeAbove !== '' && z.freeAbove !== null && z.freeAbove !== undefined ? Number(z.freeAbove) : null,
          etaDays: (z.etaDays || z.estimatedDays) ? String(z.etaDays || z.estimatedDays).trim() : null,
          isActive: z.isActive ?? true,
        };
        const shippingZone = z.id
          ? await prisma.shippingZone.update({ where: { id: Number(z.id) }, data: zoneData })
          : await prisma.shippingZone.create({ data: zoneData });
        await logAdminActivity(req, user.id, 'UPSERT_SHIPPING_ZONE', 'SHIPPING_ZONE', shippingZone.id, zoneData.governorate);
        return ok(res, { shippingZone });
      }

      return badRequest(res, 'Unsupported CMS update type');
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    const shippingZoneId = req.query.shippingZoneId ? Number(req.query.shippingZoneId) : null;
    if (shippingZoneId && Number.isInteger(shippingZoneId)) {
      const zone = await prisma.shippingZone.findUnique({ where: { id: shippingZoneId } });
      if (!zone) return badRequest(res, 'Shipping zone not found');
      const usedByOrders = await prisma.order.count({
        where: { governorate: { equals: zone.governorate } },
      });
      if (usedByOrders > 0) {
        return badRequest(
          res,
          `Cannot delete "${zone.governorate}" because ${usedByOrders} existing order(s) reference this location. Disable it instead.`
        );
      }
      await prisma.shippingZone.delete({ where: { id: shippingZoneId } });
      await logAdminActivity(req, user.id, 'DELETE_SHIPPING_ZONE', 'SHIPPING_ZONE', shippingZoneId);
      return ok(res, { deleted: true });
    }
    const id = Number(req.query.bannerId || req.body?.id);
    if (!Number.isInteger(id)) return badRequest(res, 'Valid banner ID required');
    await prisma.banner.delete({ where: { id } });
    await logAdminActivity(req, user.id, 'DELETE_BANNER', 'BANNER', id);
    return ok(res, { deleted: true });
  }

  return methodNotAllowed(res, ['GET', 'PUT', 'DELETE']);
}
