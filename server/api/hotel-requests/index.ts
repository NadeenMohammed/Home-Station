import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { sendHotelRequestEmails } from '../_lib/email.js';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  methodNotAllowed,
  serverError,
  checkRateLimit,
} from '../_lib/http.js';

function isValidOptionalUrl(val?: string | null): boolean {
  if (!val || !val.trim()) return true;
  try {
    const u = new URL(val.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

const attachmentSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  fileUrl: z.string().trim().min(1),
  mimeType: z.string().trim().max(120).optional().nullable(),
  sizeBytes: z.number().int().nonnegative().optional().nullable(),
});

const hotelRequestSchema = z.object({
  hotelName: z.string().trim().min(2, 'Hotel name is required').max(191),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(150),
  email: z.string().trim().email('Valid email address is required').max(191),
  phone: z.string().trim().min(5, 'Phone number is required').max(40),
  country: z.string().trim().min(2, 'Country is required').max(120),
  website: z
    .string()
    .trim()
    .max(512)
    .optional()
    .nullable()
    .refine(isValidOptionalUrl, 'Website URL must start with http:// or https://'),
  selectedCategories: z.array(z.string().trim().min(1)).default([]),
  selectedProducts: z.array(z.string().trim().min(1)).default([]),
  specifications: z.string().trim().max(8000).optional().nullable(),
  attachments: z.array(attachmentSchema).max(10).default([]),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'POST') {
    if (!checkRateLimit(req, 'hotel-request-submit', 10, 60_000)) {
      return badRequest(res, 'Too many requests submitted. Please wait a minute.');
    }

    try {
      const parsed = hotelRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(
          res,
          parsed.error.issues[0]?.message || 'Please complete all required fields',
          parsed.error.flatten()
        );
      }

      const d = parsed.data;
      if (d.selectedProducts.length === 0 && !d.specifications?.trim()) {
        return badRequest(res, 'Please select at least one product or provide specifications.');
      }

      const suffix = Math.floor(1000 + Math.random() * 9000);
      const requestNumber = `HMR-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${suffix}`;

      const record = await prisma.hotelManufacturingRequest.create({
        data: {
          requestNumber,
          hotelName: d.hotelName,
          contactPerson: d.contactPerson,
          email: d.email.toLowerCase(),
          phone: d.phone,
          country: d.country,
          website: d.website || null,
          selectedCategories: JSON.stringify(d.selectedCategories),
          selectedProducts: JSON.stringify(d.selectedProducts),
          specifications: d.specifications || null,
          status: 'NEW',
          attachments: d.attachments.length
            ? {
                create: d.attachments.map((att) => ({
                  fileName: att.fileName,
                  fileUrl: att.fileUrl,
                  mimeType: att.mimeType || null,
                  sizeBytes: att.sizeBytes ?? null,
                })),
              }
            : undefined,
        },
        include: { attachments: true },
      });

      const emailResult = await sendHotelRequestEmails({
        requestNumber: record.requestNumber,
        hotelName: record.hotelName,
        contactPerson: record.contactPerson,
        email: record.email,
        phone: record.phone,
        country: record.country,
        website: record.website,
        selectedCategories: d.selectedCategories,
        selectedProducts: d.selectedProducts,
        specifications: record.specifications,
        attachmentCount: record.attachments.length,
      });

      return created(res, {
        request: record,
        emailDelivered: emailResult.adminResult.sent,
      });
    } catch (err) {
      return serverError(res, err);
    }
  }

  // Admin list endpoint
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

      const requests = await prisma.hotelManufacturingRequest.findMany({
        where: {
          ...(status ? { status } : {}),
          ...(search
            ? {
                OR: [
                  { requestNumber: { contains: search } },
                  { hotelName: { contains: search } },
                  { contactPerson: { contains: search } },
                  { email: { contains: search } },
                  { country: { contains: search } },
                ],
              }
            : {}),
        },
        include: { attachments: true },
        orderBy: { createdAt: 'desc' },
      });

      return ok(res, { requests });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
