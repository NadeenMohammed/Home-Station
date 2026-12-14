import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { ok, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER', 'ORDER_MANAGER'])) {
      return forbidden(res);
    }

    const variants = await prisma.productVariant.findMany({
      include: {
        product: {
          include: {
            translations: true,
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });

    const lowStock = variants.filter(
      (v) => v.stockQuantity <= v.product.lowStockThreshold
    );

    return ok(res, { items: lowStock });
  } catch (err) {
    return serverError(res, err);
  }
}
