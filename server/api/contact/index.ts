import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { sendContactEmails } from '../_lib/email.js';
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

const contactSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(150),
  email: z.string().email('Valid email address is required').max(191),
  phone: z.string().max(32).optional(),
  orderNumber: z.string().max(40).optional(),
  subject: z.string().min(2, 'Subject is required').max(255),
  message: z.string().min(5, 'Message must be at least 5 characters').max(4000),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'POST') {
    if (!checkRateLimit(req, 'contact-submit', 10, 60_000)) {
      return badRequest(res, 'Too many messages sent. Please wait a minute.');
    }
    try {
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(res, 'Please complete all required fields', parsed.error.flatten());
      }
      const d = parsed.data;
      const emailNorm = d.email.trim().toLowerCase();
      const subjectTrim = d.subject.trim();
      const messageTrim = d.message.trim();

      // Prevent duplicate submissions within 2 minutes
      const twoMinutesAgo = new Date(Date.now() - 2 * 60_000);
      const duplicate = await prisma.contactMessage.findFirst({
        where: {
          email: emailNorm,
          subject: subjectTrim,
          message: messageTrim,
          createdAt: { gte: twoMinutesAgo },
        },
      });
      if (duplicate) {
        return ok(res, { message: duplicate, duplicate: true });
      }

      const msg = await prisma.contactMessage.create({
        data: {
          fullName: d.fullName.trim(),
          email: emailNorm,
          phone: d.phone?.trim() || null,
          orderNumber: d.orderNumber?.trim() || null,
          subject: subjectTrim,
          message: messageTrim,
          status: 'NEW',
        },
      });

      const emailResult = await sendContactEmails({
        fullName: msg.fullName,
        email: msg.email,
        phone: msg.phone,
        orderNumber: msg.orderNumber,
        subject: msg.subject,
        message: msg.message,
      });

      return created(res, {
        message: msg,
        emailDelivered: emailResult.adminResult.sent,
      });
    } catch (err) {
      return serverError(res, err);
    }
  }

  // Admin endpoints
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const messages = await prisma.contactMessage.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return ok(res, { messages });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'PATCH') {
    try {
      const id = Number(req.body?.id);
      const status = req.body?.status;
      if (!Number.isInteger(id) || !['NEW', 'READ', 'REPLIED'].includes(status)) {
        return badRequest(res, 'Valid id and status (NEW, READ, REPLIED) required');
      }
      const updated = await prisma.contactMessage.update({
        where: { id },
        data: { status },
      });
      await logAdminActivity(req, user.id, 'UPDATE_CONTACT_STATUS', 'CONTACT', id, status);
      return ok(res, { message: updated });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const id = Number(req.query.id || req.body?.id);
      if (!Number.isInteger(id)) return badRequest(res, 'Valid message ID required');
      await prisma.contactMessage.delete({ where: { id } });
      await logAdminActivity(req, user.id, 'DELETE_CONTACT_MESSAGE', 'CONTACT', id);
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
}
