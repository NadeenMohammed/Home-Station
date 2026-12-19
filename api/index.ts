import type { VercelRequest, VercelResponse } from '@vercel/node';

import health from '../server/api/health.js';
import authLogin from '../server/api/auth/login.js';
import authLogout from '../server/api/auth/logout.js';
import authMe from '../server/api/auth/me.js';
import authRegister from '../server/api/auth/register.js';
import cartIndex from '../server/api/cart/index.js';
import cartItems from '../server/api/cart/items.js';
import cartItemById from '../server/api/cart/items/[id].js';
import categoriesIndex from '../server/api/categories/index.js';
import categoryById from '../server/api/categories/[id].js';
import cmsIndex from '../server/api/cms/index.js';
import contactIndex from '../server/api/contact/index.js';
import couponsIndex from '../server/api/coupons/index.js';
import couponsValidate from '../server/api/coupons/validate.js';
import couponById from '../server/api/coupons/[id].js';
import customersIndex from '../server/api/customers/index.js';
import customerById from '../server/api/customers/[id].js';
import dashboardLowStock from '../server/api/dashboard/low-stock.js';
import dashboardRecentOrders from '../server/api/dashboard/recent-orders.js';
import dashboardSales from '../server/api/dashboard/sales.js';
import dashboardStats from '../server/api/dashboard/stats.js';
import hotelPartnersIndex from '../server/api/hotel-partners/index.js';
import hotelPartnerById from '../server/api/hotel-partners/[id].js';
import hotelQuotationsIndex from '../server/api/hotel-quotations/index.js';
import hotelQuotationById from '../server/api/hotel-quotations/[id].js';
import hotelQuotationPdf from '../server/api/hotel-quotations/[id]/pdf.js';
import hotelQuotationRevise from '../server/api/hotel-quotations/[id]/revise.js';
import hotelQuotationSendEmail from '../server/api/hotel-quotations/[id]/send-email.js';
import hotelQuotationWhatsappLog from '../server/api/hotel-quotations/[id]/whatsapp-log.js';
import hotelRequestsIndex from '../server/api/hotel-requests/index.js';
import hotelRequestById from '../server/api/hotel-requests/[id].js';
import hotelRequestsUpload from '../server/api/hotel-requests/upload.js';
import inventoryIndex from '../server/api/inventory/index.js';
import newsletterIndex from '../server/api/newsletter/index.js';
import ordersIndex from '../server/api/orders/index.js';
import orderById from '../server/api/orders/[id].js';
import orderStatus from '../server/api/orders/[id]/status.js';
import paymobCallback from '../server/api/payments/paymob/callback.js';
import paymobInitiate from '../server/api/payments/paymob/initiate.js';
import paymobTest from '../server/api/payments/paymob/test.js';
import productsIndex from '../server/api/products/index.js';
import productById from '../server/api/products/[id].js';
import reviewsIndex from '../server/api/reviews/index.js';
import uploadIndex from '../server/api/upload/index.js';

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
  '/api/hotel-partners': hotelPartnersIndex,
  '/api/hotel-quotations': hotelQuotationsIndex,
  '/api/hotel-requests': hotelRequestsIndex,
  '/api/hotel-requests/upload': hotelRequestsUpload,
  '/api/inventory': inventoryIndex,
  '/api/newsletter': newsletterIndex,
  '/api/orders': ordersIndex,
  '/api/payments/paymob/callback': paymobCallback,
  '/api/payments/paymob/initiate': paymobInitiate,
  '/api/payments/paymob/test': paymobTest,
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
  { pattern: /^\/api\/hotel-partners\/([^/]+)$/, paramName: 'id', handler: hotelPartnerById },
  { pattern: /^\/api\/hotel-quotations\/([^/]+)\/pdf$/, paramName: 'id', handler: hotelQuotationPdf },
  { pattern: /^\/api\/hotel-quotations\/([^/]+)\/revise$/, paramName: 'id', handler: hotelQuotationRevise },
  { pattern: /^\/api\/hotel-quotations\/([^/]+)\/send-email$/, paramName: 'id', handler: hotelQuotationSendEmail },
  { pattern: /^\/api\/hotel-quotations\/([^/]+)\/whatsapp-log$/, paramName: 'id', handler: hotelQuotationWhatsappLog },
  { pattern: /^\/api\/hotel-quotations\/([^/]+)$/, paramName: 'id', handler: hotelQuotationById },
  { pattern: /^\/api\/hotel-requests\/([^/]+)$/, paramName: 'id', handler: hotelRequestById },
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const rawQueryPath = req.query?.__path;
    const pathFromQuery = Array.isArray(rawQueryPath) ? rawQueryPath.join('/') : rawQueryPath;
    const rawPath = pathFromQuery ? `/api/${pathFromQuery}` : urlObj.pathname;
    const pathname = rawPath.replace(/\/+$/, '') || '/';

    const exact = EXACT_ROUTES[pathname];
    if (exact) {
      return await exact(req, res);
    }

    for (const route of PARAM_ROUTES) {
      const match = pathname.match(route.pattern);
      if (match) {
        req.query = {
          ...(req.query || {}),
          [route.paramName]: decodeURIComponent(match[1]),
        };
        return await route.handler(req, res);
      }
    }

    return res.status(404).json({ error: `API route not found: ${pathname}` });
  } catch (err) {
    console.error('[Vercel API Error]', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
