import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../../_lib/auth.js';
import { generateQuotationPdfBuffer } from '../../_lib/quotationPdf.js';
import { sendHotelQuotationEmail } from '../../_lib/email.js';
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../../_lib/http.js';

const sendEmailSchema = z.object({
  to: z.string().trim().email('Valid recipient email is required'),
  subject: z.string().trim().min(2, 'Email subject is required').max(255),
  message: z.string().trim().min(5, 'Email message is required').max(5000),
});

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
    const parsed = sendEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, parsed.error.issues[0]?.message || 'Invalid email parameters');
    }

    const quotation = await prisma.hotelQuotation.findUnique({
      where: { id },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        request: true,
      },
    });
    if (!quotation) return notFound(res, 'Quotation not found');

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

    const emailRes = await sendHotelQuotationEmail({
      to: parsed.data.to,
      subject: parsed.data.subject,
      message: parsed.data.message,
      quotationNumber: quotation.quotationNumber,
      pdfBuffer,
    });

    await prisma.hotelQuotationDeliveryLog.create({
      data: {
        quotationId: quotation.id,
        channel: 'EMAIL',
        recipient: parsed.data.to,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: emailRes.sent ? 'SENT' : 'FAILED',
        errorMessage: emailRes.sent ? null : emailRes.reason || 'Email delivery failed',
      },
    });

    if (!emailRes.sent) {
      return res.status(502).json({
        error:
          emailRes.reason === 'SMTP_NOT_CONFIGURED'
            ? 'SMTP email service is not configured (SMTP_HOST / SMTP_USER / SMTP_PASS missing). Delivery was logged as FAILED.'
            : `Email delivery failed: ${emailRes.reason || 'Unknown SMTP error'}`,
        sent: false,
      });
    }

    const batch: any[] = [
      prisma.hotelQuotation.update({
        where: { id: quotation.id },
        data: {
          status: 'SENT',
          sentAt: quotation.sentAt || new Date(),
        },
      }),
    ];

    if (['NEW', 'UNDER_REVIEW'].includes(quotation.request.status)) {
      batch.push(
        prisma.hotelManufacturingRequest.update({
          where: { id: quotation.requestId },
          data: { status: 'QUOTATION_SENT' },
        })
      );
    }

    await prisma.$transaction(batch);
    await logAdminActivity(
      req,
      user.id,
      'SEND_HOTEL_QUOTATION_EMAIL',
      'HOTEL_QUOTATION',
      quotation.id,
      `${quotation.quotationNumber} -> ${parsed.data.to}`
    );

    return ok(res, { sent: true, messageId: emailRes.messageId });
  } catch (err) {
    return serverError(res, err);
  }
}
