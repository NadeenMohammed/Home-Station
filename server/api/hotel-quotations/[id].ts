import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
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
import {
  ALLOWED_QUOTATION_STATUSES,
  computeQuotationTotals,
  quotationPayloadSchema,
} from './index.js';

const statusOnlySchema = z.object({
  status: z.enum(ALLOWED_QUOTATION_STATUSES),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return badRequest(res, 'Valid quotation ID is required');
  }

  if (req.method === 'GET') {
    try {
      const quotation = await prisma.hotelQuotation.findUnique({
        where: { id },
        include: {
          items: { orderBy: { sortOrder: 'asc' } },
          deliveryLogs: { orderBy: { createdAt: 'desc' } },
          request: { select: { requestNumber: true } },
        },
      });
      if (!quotation) return notFound(res, 'Quotation not found');
      return ok(res, { quotation });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    try {
      const existing = await prisma.hotelQuotation.findUnique({ where: { id } });
      if (!existing) return notFound(res, 'Quotation not found');

      // Status-only update (allowed on any quotation, e.g. marking Accepted/Rejected/Expired)
      if (req.body && Object.keys(req.body).length === 1 && typeof req.body.status === 'string') {
        const parsedStatus = statusOnlySchema.safeParse(req.body);
        if (!parsedStatus.success) {
          return badRequest(res, 'Invalid quotation status');
        }
        const quotation = await prisma.hotelQuotation.update({
          where: { id },
          data: { status: parsedStatus.data.status },
          include: {
            items: { orderBy: { sortOrder: 'asc' } },
            deliveryLogs: { orderBy: { createdAt: 'desc' } },
            request: { select: { requestNumber: true } },
          },
        });
        await logAdminActivity(
          req,
          user.id,
          'UPDATE_HOTEL_QUOTATION_STATUS',
          'HOTEL_QUOTATION',
          id,
          `${quotation.quotationNumber} -> ${quotation.status}`
        );
        return ok(res, { quotation });
      }

      // Protect sent/viewed/accepted quotations from being overwritten
      if (['SENT', 'VIEWED', 'ACCEPTED'].includes(existing.status)) {
        return badRequest(
          res,
          'Sent quotations cannot be overwritten. Please create a revised version instead.'
        );
      }

      const parsed = quotationPayloadSchema.safeParse({
        ...req.body,
        requestId: existing.requestId,
      });
      if (!parsed.success) {
        return badRequest(
          res,
          parsed.error.issues[0]?.message || 'Invalid quotation update payload',
          parsed.error.flatten()
        );
      }

      const d = parsed.data;
      const totals = computeQuotationTotals(d.items, d.additionalCharges, d.taxRate);

      await prisma.$transaction([
        prisma.hotelQuotationItem.deleteMany({ where: { quotationId: id } }),
        prisma.hotelQuotation.update({
          where: { id },
          data: {
            status: d.status,
            quotationDate: d.quotationDate ? new Date(d.quotationDate) : existing.quotationDate,
            validUntil: d.validUntil ? new Date(d.validUntil) : null,
            currency: d.currency.toUpperCase(),
            hotelName: d.hotelName,
            contactPerson: d.contactPerson,
            email: d.email.toLowerCase(),
            phone: d.phone,
            country: d.country,
            website: d.website || null,
            subtotal: totals.subtotal,
            discountTotal: totals.discountTotal,
            additionalCharges: totals.additionalCharges,
            taxRate: totals.taxRate,
            taxAmount: totals.taxAmount,
            grandTotal: totals.grandTotal,
            paymentTerms: d.paymentTerms || null,
            deliveryTerms: d.deliveryTerms || null,
            estimatedProductionTime: d.estimatedProductionTime || null,
            quotationValidity: d.quotationValidity || null,
            specialConditions: d.specialConditions || null,
            additionalNotes: d.additionalNotes || null,
            items: { create: totals.normalizedItems },
          },
        }),
      ]);

      const quotation = await prisma.hotelQuotation.findUnique({
        where: { id },
        include: {
          items: { orderBy: { sortOrder: 'asc' } },
          deliveryLogs: { orderBy: { createdAt: 'desc' } },
          request: { select: { requestNumber: true } },
        },
      });

      await logAdminActivity(
        req,
        user.id,
        'UPDATE_HOTEL_QUOTATION',
        'HOTEL_QUOTATION',
        id,
        existing.quotationNumber
      );
      return ok(res, { quotation });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const existing = await prisma.hotelQuotation.findUnique({ where: { id } });
      if (!existing) return notFound(res, 'Quotation not found');
      if (['SENT', 'VIEWED', 'ACCEPTED'].includes(existing.status)) {
        return badRequest(res, 'Sent or accepted quotations cannot be deleted.');
      }

      await prisma.hotelQuotation.delete({ where: { id } });
      await logAdminActivity(
        req,
        user.id,
        'DELETE_HOTEL_QUOTATION',
        'HOTEL_QUOTATION',
        id,
        existing.quotationNumber
      );
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
}
