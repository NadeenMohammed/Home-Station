import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../../_lib/auth.js';
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../../_lib/http.js';

const whatsappSchema = z.object({
  phone: z.string().trim().min(6, 'Phone number is required').max(40),
  message: z.string().trim().min(5, 'Message is required').max(4000),
});

function formatInternationalDigits(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  // Egyptian local mobile format e.g. 010... -> 2010...
  if (cleaned.startsWith('01') && cleaned.length === 11) return `2${cleaned}`;
  return cleaned;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return badRequest(res, 'Valid quotation ID is required');
  }

  try {
    const parsed = whatsappSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, parsed.error.issues[0]?.message || 'Invalid WhatsApp payload');
    }

    const quotation = await prisma.hotelQuotation.findUnique({ where: { id } });
    if (!quotation) return notFound(res, 'Quotation not found');

    const digits = formatInternationalDigits(parsed.data.phone);
    if (digits.length < 8) {
      return badRequest(res, 'Please enter a valid international WhatsApp number');
    }

    const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
    const host =
      (req.headers['x-forwarded-host'] as string) ||
      req.headers.host ||
      'homestation-wine.vercel.app';
    const origin = (process.env.SITE_URL || `${proto}://${host}`).replace(/\/+$/, '');
    const pdfUrl = `${origin}/api/hotel-quotations/${quotation.id}/pdf?token=${quotation.accessToken}`;

    const finalMessage = parsed.data.message.replace(/\[Secure PDF Link\]/gi, pdfUrl);
    const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(finalMessage)}`;

    await prisma.hotelQuotationDeliveryLog.create({
      data: {
        quotationId: quotation.id,
        channel: 'WHATSAPP',
        recipient: `+${digits}`,
        message: finalMessage,
        status: 'OPENED_CHAT',
      },
    });

    await logAdminActivity(
      req,
      user.id,
      'OPEN_HOTEL_QUOTATION_WHATSAPP',
      'HOTEL_QUOTATION',
      quotation.id,
      `${quotation.quotationNumber} -> +${digits}`
    );

    return ok(res, {
      waUrl,
      pdfUrl,
      formattedPhone: `+${digits}`,
      confirmedDelivery: false,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
