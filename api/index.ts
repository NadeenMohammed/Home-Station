import type { VercelRequest, VercelResponse } from '@vercel/node';

import health from '../server/api/health';
import authLogin from '../server/api/auth/login';
import authLogout from '../server/api/auth/logout';
import authMe from '../server/api/auth/me';
import authRegister from '../server/api/auth/register';
import cartIndex from '../server/api/cart/index';
import cartItems from '../server/api/cart/items';
import cartItemById from '../server/api/cart/items/[id]';
import categoriesIndex from '../server/api/categories/index';
import categoryById from '../server/api/categories/[id]';
import cmsIndex from '../server/api/cms/index';
import contactIndex from '../server/api/contact/index';
import couponsIndex from '../server/api/coupons/index';
import couponsValidate from '../server/api/coupons/validate';
import couponById from '../server/api/coupons/[id]';
import customersIndex from '../server/api/customers/index';
import customerById from '../server/api/customers/[id]';
import dashboardLowStock from '../server/api/dashboard/low-stock';
import dashboardRecentOrders from '../server/api/dashboard/recent-orders';
import dashboardSales from '../server/api/dashboard/sales';
import dashboardStats from '../server/api/dashboard/stats';
import inventoryIndex from '../server/api/inventory/index';
import newsletterIndex from '../server/api/newsletter/index';
import ordersIndex from '../server/api/orders/index';
import orderById from '../server/api/orders/[id]';
import orderStatus from '../server/api/orders/[id]/status';
import productsIndex from '../server/api/products/index';
import productById from '../server/api/products/[id]';
import reviewsIndex from '../server/api/reviews/index';
import uploadIndex from '../server/api/upload/index';

type Handler = (req: VercelRequest, res: VercelResponse) => unknown | Promise<unknown>;

const EXACT_ROUTES: Record<string, Handler> = {
  '/api/health': health,
  '/api/auth/login': authLogin,
  '/api/auth/logout': authLogout,
  '/api/auth/me': authMe,
  '/api/auth/register': authRegister,
  '/api/cart': cartIndex,
  '/api/cart/items': cartItems,
  '/api/categories': categoriesIndex,
  '/api/cms': cmsIndex,
  '/api/contact': contactIndex,
  '/api/coupons': couponsIndex,
  '/api/coupons/validate': couponsValidate,
  '/api/customers': customersIndex,
  '/api/dashboard/low-stock': dashboardLowStock,
  '/api/dashboard/recent-orders': dashboardRecentOrders,
  '/api/dashboard/sales': dashboardSales,
  '/api/dashboard/stats': dashboardStats,
  '/api/inventory': inventoryIndex,
  '/api/newsletter': newsletterIndex,
  '/api/orders': ordersIndex,
  '/api/products': productsIndex,
  '/api/reviews': reviewsIndex,
  '/api/upload': uploadIndex,
};

const PARAM_ROUTES: Array<{ pattern: RegExp; paramName: string; handler: Handler }> = [
  { pattern: /^\/api\/orders\/([^/]+)\/status$/, paramName: 'id', handler: orderStatus },
  { pattern: /^\/api\/orders\/([^/]+)$/, paramName: 'id', handler: orderById },
  { pattern: /^\/api\/products\/([^/]+)$/, paramName: 'id', handler: productById },
  { pattern: /^\/api\/categories\/([^/]+)$/, paramName: 'id', handler: categoryById },
  { pattern: /^\/api\/cart\/items\/([^/]+)$/, paramName: 'id', handler: cartItemById },
  { pattern: /^\/api\/coupons\/([^/]+)$/, paramName: 'id', handler: couponById },
  { pattern: /^\/api\/customers\/([^/]+)$/, paramName: 'id', handler: customerById },
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const rawQueryPath = req.query?.__path;
  const pathFromQuery = Array.isArray(rawQueryPath) ? rawQueryPath.join('/') : rawQueryPath;
  const rawPath = pathFromQuery ? `/api/${pathFromQuery}` : urlObj.pathname;
  const pathname = rawPath.replace(/\/+$/, '') || '/';

  const exact = EXACT_ROUTES[pathname];
  if (exact) {
    return exact(req, res);
  }

  for (const route of PARAM_ROUTES) {
    const match = pathname.match(route.pattern);
    if (match) {
      req.query = {
        ...(req.query || {}),
        [route.paramName]: decodeURIComponent(match[1]),
      };
      return route.handler(req, res);
    }
  }

  return res.status(404).json({ error: `API route not found: ${pathname}` });
}
