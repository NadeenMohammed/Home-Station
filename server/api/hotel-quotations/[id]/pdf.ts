import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole } from '../../_lib/auth.js';
import { generateQuotationPdfBuffer } from '../../_lib/quotationPdf.js';
import { badRequest, notFound, unauthorized, methodNotAllowed, serverError } from '../../_lib/http.js';

function safeTokenMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return badRequest(res, 'Valid quotation ID is required');
  }

  try {
    const quotation = await prisma.hotelQuotation.findUnique({
      where: { id },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        request: { select: { requestNumber: true } },
      },
    });
    if (!quotation) return notFound(res, 'Quotation not found');

    const tokenParam = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const hasValidToken = Boolean(tokenParam && safeTokenMatch(tokenParam, quotation.accessToken));

    if (!hasValidToken) {
      const user = await getAuthUser(req);
      if (!user || !hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) {
        return unauthorized(res, 'Unauthorized PDF access');
      }
    } else if (quotation.status === 'SENT') {
      await prisma.hotelQuotation.update({
        where: { id: quotation.id },
        data: { status: 'VIEWED' },
      });
    }

    const pdfBuffer = await generateQuotationPdfBuffer({
      quotationNumber: quotation.quotationNumber,
      revisionNumber: quotation.revisionNumber,
      status: quotation.status,
      quotationDate: quotation.quotationDate,
      validUntil: quotation.validUntil,
      requestNumber: quotation.request.requestNumber,
      currency: quotation.currency,
      hotelName: quotation.hotelName,
      contactPerson: quotation.contactPerson,
      email: quotation.email,
      phone: quotation.phone,
      country: quotation.country,
      website: quotation.website,
      items: quotation.items.map((it) => ({
        name: it.name,
        description: it.description,
        quantity: it.quantity,
        unitPrice: Number(it.unitPrice),
        discount: Number(it.discount),
        lineTotal: Number(it.lineTotal),
        notes: it.notes,
      })),
      subtotal: Number(quotation.subtotal),
      discountTotal: Number(quotation.discountTotal),
      additionalCharges: Number(quotation.additionalCharges),
      taxRate: Number(quotation.taxRate),
      taxAmount: Number(quotation.taxAmount),
      grandTotal: Number(quotation.grandTotal),
      paymentTerms: quotation.paymentTerms,
      deliveryTerms: quotation.deliveryTerms,
      estimatedProductionTime: quotation.estimatedProductionTime,
      quotationValidity: quotation.quotationValidity,
      specialConditions: quotation.specialConditions,
      additionalNotes: quotation.additionalNotes,
    });

    const download = req.query.download === '1';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${download ? 'attachment' : 'inline'}; filename="${quotation.quotationNumber}.pdf"`
    );
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    return serverError(res, err);
  }
}
