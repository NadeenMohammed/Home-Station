import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, created, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

function isValidImageRef(val: string): boolean {
  const s = val.trim();
  if (!s) return true;
  return s.startsWith('/') || s.startsWith('https://') || s.startsWith('http://') || s.startsWith('data:image/');
}

function isValidOptionalUrl(val?: string | null): boolean {
  if (!val || !val.trim()) return true;
  try {
    const u = new URL(val.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `partner-${Date.now()}`;
}

export const hotelPartnerSchema = z.object({
  name: z.string().trim().min(2, 'Partner name must be at least 2 characters').max(191),
  imageUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => v || '')
    .refine(isValidImageRef, 'Invalid image URL or data'),
  location: z.string().trim().max(191).optional().nullable(),
  description: z.string().trim().max(3000).optional().nullable(),
  websiteUrl: z
    .string()
    .trim()
    .max(512)
    .optional()
    .nullable()
    .refine(isValidOptionalUrl, 'Website URL must start with http:// or https://'),
  displayOrder: z.coerce.number().int().min(0).max(99999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      const includeAll = req.query.all === 'true';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

      if (includeAll) {
        const user = await getAuthUser(req);
        if (!user) return unauthorized(res);
        if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);
      }

      const partners = await prisma.hotelPartner.findMany({
        where: {
          ...(includeAll ? {} : { isActive: true }),
          ...(search
            ? {
                OR: [
                  { name: { contains: search } },
                  { location: { contains: search } },
                ],
              }
            : {}),
        },
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
      });

      return ok(res, { partners });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const user = await getAuthUser(req);
      if (!user) return unauthorized(res);
      if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

      const parsed = hotelPartnerSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(res, parsed.error.issues[0]?.message || 'Invalid hotel partner data');
      }

      const data = parsed.data;
      const baseSlug = toSlug(data.name);
      const existingSlug = await prisma.hotelPartner.findUnique({ where: { slug: baseSlug } });
      const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

      const partner = await prisma.hotelPartner.create({
        data: {
          name: data.name,
          slug,
          imageUrl: data.imageUrl,
          location: data.location || null,
          description: data.description || null,
          websiteUrl: data.websiteUrl || null,
          displayOrder: data.displayOrder ?? 0,
          isActive: data.isActive ?? true,
        },
      });

      await logAdminActivity(req, user.id, 'CREATE_HOTEL_PARTNER', 'HOTEL_PARTNER', partner.id, partner.name);
      return created(res, { partner });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
