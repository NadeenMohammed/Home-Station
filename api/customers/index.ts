import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { ok, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'ORDER_MANAGER'])) return forbidden(res);

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const customers = await prisma.user.findMany({
      where: {
        role: { name: 'CUSTOMER' },
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        preferredLang: true,
        isActive: true,
        createdAt: true,
        addresses: true,
        orders: {
          select: { id: true, total: true, status: true, createdAt: true },
        },
      },
    });

    const formatted = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      preferredLang: c.preferredLang,
      isActive: c.isActive,
      createdAt: c.createdAt,
      addresses: c.addresses,
      totalOrders: c.orders.length,
      totalSpending: c.orders
        .filter((o) => !['CANCELLED', 'REFUNDED'].includes(o.status))
        .reduce((sum, o) => sum + Number(o.total), 0),
    }));

    return ok(res, { customers: formatted });
  } catch (err) {
    return serverError(res, err);
  }
}
