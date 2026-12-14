import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, notFound, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

    const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id);
    if (!Number.isInteger(id)) return badRequest(res, 'Invalid customer ID');

    const customer = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        preferredLang: true,
        createdAt: true,
        addresses: true,
        orders: {
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        },
      },
    });

    if (!customer) return notFound(res, 'Customer not found');
    return ok(res, { customer });
  } catch (err) {
    return serverError(res, err);
  }
}
