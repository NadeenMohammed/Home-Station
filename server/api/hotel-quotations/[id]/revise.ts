import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../../_lib/auth.js';
import {
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../../_lib/http.js';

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
    const source = await prisma.hotelQuotation.findUnique({
      where: { id },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!source) return notFound(res, 'Source quotation not found');

    const siblings = await prisma.hotelQuotation.findMany({
      where: { requestId: source.requestId },
      select: { revisionNumber: true },
    });
    const maxRevision = siblings.reduce((m, s) => Math.max(m, s.revisionNumber), 1);
    const nextRevision = maxRevision + 1;

    const baseNumber = source.quotationNumber.replace(/-R\d+$/i, '');
    const quotationNumber = `${baseNumber}-R${nextRevision}`;
    const accessToken = crypto.randomBytes(24).toString('hex');

    const revised = await prisma.hotelQuotation.create({
      data: {
        requestId: source.requestId,
        quotationNumber,
        revisionNumber: nextRevision,
        parentQuotationId: source.id,
        status: 'DRAFT',
        quotationDate: new Date(),
        validUntil: source.validUntil,
        currency: source.currency,
        hotelName: source.hotelName,
        contactPerson: source.contactPerson,
        email: source.email,
        phone: source.phone,
        country: source.country,
        website: source.website,
        subtotal: source.subtotal,
        discountTotal: source.discountTotal,
        additionalCharges: source.additionalCharges,
        taxRate: source.taxRate,
        taxAmount: source.taxAmount,
        grandTotal: source.grandTotal,
        paymentTerms: source.paymentTerms,
        deliveryTerms: source.deliveryTerms,
        estimatedProductionTime: source.estimatedProductionTime,
        quotationValidity: source.quotationValidity,
        specialConditions: source.specialConditions,
        additionalNotes: source.additionalNotes,
        accessToken,
        items: {
          create: source.items.map((item) => ({
            sortOrder: item.sortOrder,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            lineTotal: item.lineTotal,
            notes: item.notes,
          })),
        },
      },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        deliveryLogs: { orderBy: { createdAt: 'desc' } },
        request: { select: { requestNumber: true } },
      },
    });

    await logAdminActivity(
      req,
      user.id,
      'REVISE_HOTEL_QUOTATION',
      'HOTEL_QUOTATION',
      revised.id,
      `${revised.quotationNumber} (from ${source.quotationNumber})`
    );
    return created(res, { quotation: revised });
  } catch (err) {
    return serverError(res, err);
  }
}
