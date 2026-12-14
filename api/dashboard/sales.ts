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

    const orders = await prisma.order.findMany({
      where: { status: { notIn: ['CANCELLED', 'REFUNDED'] } },
      include: {
        items: {
          include: {
            product: {
              include: { category: { include: { translations: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Monthly revenue & orders
    const monthlyMap = new Map<string, { month: string; revenue: number; orders: number }>();
    const categoryMap = new Map<string, { nameEn: string; nameAr: string; revenue: number }>();
    const productMap = new Map<number, { id: number; name: string; sku: string; units: number; revenue: number }>();
    const statusMap = new Map<string, number>();

    const allOrders = await prisma.order.findMany({ select: { status: true } });
    for (const o of allOrders) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
    }

    for (const o of orders) {
      const monthKey = o.createdAt.toISOString().slice(0, 7);
      const existingMonth = monthlyMap.get(monthKey) || { month: monthKey, revenue: 0, orders: 0 };
      existingMonth.revenue += Number(o.total);
      existingMonth.orders += 1;
      monthlyMap.set(monthKey, existingMonth);

      for (const item of o.items) {
        const cat = item.product?.category;
        if (cat) {
          const nameEn = cat.translations.find((t) => t.locale === 'en')?.name || cat.slug;
          const nameAr = cat.translations.find((t) => t.locale === 'ar')?.name || nameEn;
          const prevCat = categoryMap.get(cat.slug) || { nameEn, nameAr, revenue: 0 };
          prevCat.revenue += Number(item.lineTotal);
          categoryMap.set(cat.slug, prevCat);
        }

        const prevProd = productMap.get(item.productId) || {
          id: item.productId,
          name: item.productName,
          sku: item.sku,
          units: 0,
          revenue: 0,
        };
        prevProd.units += item.quantity;
        prevProd.revenue += Number(item.lineTotal);
        productMap.set(item.productId, prevProd);
      }
    }

    return ok(res, {
      monthlySales: Array.from(monthlyMap.values()),
      revenueByCategory: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
      bestSellingProducts: Array.from(productMap.values()).sort((a, b) => b.units - a.units).slice(0, 5),
      orderStatusBreakdown: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    });
  } catch (err) {
    return serverError(res, err);
  }
}
