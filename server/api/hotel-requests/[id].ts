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

const VALID_STATUSES = [
  'NEW',
  'UNDER_REVIEW',
  'QUOTATION_SENT',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;

const updateRequestSchema = z.object({
  status: z.enum(VALID_STATUSES).optional(),
  internalNotes: z.string().max(4000).optional().nullable(),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return badRequest(res, 'Valid request ID is required');
  }

  if (req.method === 'GET') {
    try {
      const request = await prisma.hotelManufacturingRequest.findUnique({
        where: { id },
        include: { attachments: true },
      });
      if (!request) return notFound(res, 'Hotel manufacturing request not found');
      return ok(res, { request });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    try {
      const existing = await prisma.hotelManufacturingRequest.findUnique({ where: { id } });
      if (!existing) return notFound(res, 'Hotel manufacturing request not found');

      const parsed = updateRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return badRequest(res, parsed.error.issues[0]?.message || 'Invalid update payload');
      }

      const d = parsed.data;
      const request = await prisma.hotelManufacturingRequest.update({
        where: { id },
        data: {
          ...(d.status !== undefined ? { status: d.status } : {}),
          ...(d.internalNotes !== undefined ? { internalNotes: d.internalNotes || null } : {}),
        },
        include: { attachments: true },
      });

      await logAdminActivity(
        req,
        user.id,
        'UPDATE_HOTEL_REQUEST',
        'HOTEL_REQUEST',
        request.id,
        `${request.requestNumber} -> ${request.status}`
      );
      return ok(res, { request });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const existing = await prisma.hotelManufacturingRequest.findUnique({ where: { id } });
      if (!existing) return notFound(res, 'Hotel manufacturing request not found');

      await prisma.hotelManufacturingRequest.delete({ where: { id } });
      await logAdminActivity(
        req,
        user.id,
        'DELETE_HOTEL_REQUEST',
        'HOTEL_REQUEST',
        id,
        existing.requestNumber
      );
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
}
