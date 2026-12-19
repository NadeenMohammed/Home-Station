import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../_lib/http.js';

export const ALLOWED_QUOTATION_STATUSES = [
  'DRAFT',
  'READY_TO_SEND',
  'SENT',
  'VIEWED',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
] as const;

export const quotationItemSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required').max(255),
  description: z.string().trim().max(3000).optional().nullable(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000000),
  unitPrice: z.coerce.number().min(0, 'Unit price cannot be negative').max(100000000),
  discount: z.coerce.number().min(0, 'Discount cannot be negative').max(100000000).default(0),
  notes: z.string().trim().max(1500).optional().nullable(),
});

export const quotationPayloadSchema = z.object({
  requestId: z.coerce.number().int().positive(),
  status: z.enum(['DRAFT', 'READY_TO_SEND']).optional().default('DRAFT'),
  quotationDate: z.string().optional().nullable(),
  validUntil: z.string().optional().nullable(),
  currency: z.string().trim().min(2).max(10).default('EGP'),
  hotelName: z.string().trim().min(2).max(191),
  contactPerson: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(4).max(40),
  country: z.string().trim().min(2).max(120),
  website: z.string().trim().max(512).optional().nullable(),
  additionalCharges: z.coerce.number().min(0).max(100000000).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  paymentTerms: z.string().trim().max(3000).optional().nullable(),
  deliveryTerms: z.string().trim().max(3000).optional().nullable(),
  estimatedProductionTime: z.string().trim().max(255).optional().nullable(),
  quotationValidity: z.string().trim().max(255).optional().nullable(),
  specialConditions: z.string().trim().max(3000).optional().nullable(),
  additionalNotes: z.string().trim().max(3000).optional().nullable(),
  items: z.array(quotationItemSchema).min(1, 'At least one quotation item is required'),
});

export function computeQuotationTotals(
  items: Array<z.infer<typeof quotationItemSchema>>,
  additionalCharges: number,
  taxRate: number
) {
  let subtotal = 0;
  let discountTotal = 0;

  const normalizedItems = items.map((item, idx) => {
    const gross = Number((item.quantity * item.unitPrice).toFixed(2));
    const itemDiscount = Math.min(gross, Number((item.discount || 0).toFixed(2)));
    const lineTotal = Number((gross - itemDiscount).toFixed(2));
    subtotal += gross;
    discountTotal += itemDiscount;
    return {
      sortOrder: idx,
      name: item.name,
      description: item.description || null,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice.toFixed(2)),
      discount: itemDiscount,
      lineTotal,
      notes: item.notes || null,
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  discountTotal = Number(discountTotal.toFixed(2));
  const extra = Number((additionalCharges || 0).toFixed(2));
  const taxableBase = Math.max(0, subtotal - discountTotal + extra);
  const cleanTaxRate = Number((taxRate || 0).toFixed(2));
  const taxAmount = Number(((taxableBase * cleanTaxRate) / 100).toFixed(2));
  const grandTotal = Number((taxableBase + taxAmount).toFixed(2));

  return {
    normalizedItems,
    subtotal,
    discountTotal,
    additionalCharges: extra,
    taxRate: cleanTaxRate,
    taxAmount,
    grandTotal,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const requestId = req.query.requestId ? Number(req.query.requestId) : undefined;
      const quotations = await prisma.hotelQuotation.findMany({
        where: requestId && Number.isInteger(requestId) ? { requestId } : undefined,
        include: {
          items: { orderBy: { sortOrder: 'asc' } },
          deliveryLogs: { orderBy: { createdAt: 'desc' } },
          request: { select: { requestNumber: true } },
        },
        orderBy: [{ createdAt: 'desc' }],
      });
      return ok(res, { quotations });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const parsed = quotationPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(
          res,
          parsed.error.issues[0]?.message || 'Invalid quotation payload',
          parsed.error.flatten()
        );
      }

      const d = parsed.data;
      const inquiry = await prisma.hotelManufacturingRequest.findUnique({
        where: { id: d.requestId },
      });
      if (!inquiry) return notFound(res, 'Related hotel manufacturing request not found');

      const totals = computeQuotationTotals(d.items, d.additionalCharges, d.taxRate);
      const rand = Math.floor(1000 + Math.random() * 9000);
      const quotationNumber = `QT-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${rand}`;
      const accessToken = crypto.randomBytes(24).toString('hex');

      const quotation = await prisma.hotelQuotation.create({
        data: {
          requestId: d.requestId,
          quotationNumber,
          revisionNumber: 1,
          status: d.status,
          quotationDate: d.quotationDate ? new Date(d.quotationDate) : new Date(),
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
          accessToken,
          items: { create: totals.normalizedItems },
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
        'CREATE_HOTEL_QUOTATION',
        'HOTEL_QUOTATION',
        quotation.id,
        `${quotation.quotationNumber} for ${inquiry.requestNumber}`
      );
      return created(res, { quotation });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
