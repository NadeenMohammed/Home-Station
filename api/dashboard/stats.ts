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

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      revenueAgg,
      totalProducts,
      activeProducts,
      registeredCustomers,
      variants,
      latestCustomers,
      recentActivities,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }),
      prisma.order.aggregate({
        where: { status: { notIn: ['CANCELLED', 'REFUNDED'] } },
        _sum: { total: true },
      }),
      prisma.product.count(),
      prisma.product.count({ where: { status: 'PUBLISHED' } }),
      prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
      prisma.productVariant.findMany({
        select: { stockQuantity: true, product: { select: { lowStockThreshold: true } } },
      }),
      prisma.user.findMany({
        where: { role: { name: 'CUSTOMER' } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, email: true, phone: true, createdAt: true },
      }),
      prisma.adminActivityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    const lowStockCount = variants.filter(
      (v) => v.stockQuantity <= v.product.lowStockThreshold
    ).length;

    return ok(res, {
      stats: {
        totalOrders,
        pendingOrders,
        completedOrders,
        totalRevenue: Number(revenueAgg._sum.total || 0),
        totalProducts,
        activeProducts,
        registeredCustomers,
        lowStockProducts: lowStockCount,
      },
      latestCustomers,
      recentActivities,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
