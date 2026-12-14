import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Prisma } from '@prisma/client';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { resolveCart } from '../cart/index.js';
import { deductOrderStockTx } from '../_lib/inventory.js';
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
import { checkoutInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleListOrders(req, res);
  if (req.method === 'POST') return handleCreateOrder(req, res);
  return methodNotAllowed(res, ['GET', 'POST']);
}

async function handleListOrders(req: VercelRequest, res: VercelResponse) {
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);

    const isStaff = hasRole(user.role, ['ADMIN', 'ORDER_MANAGER', 'INVENTORY_MANAGER']);
    const q = req.query;
    const page = Math.max(1, Number(q.page || 1));
    const limit = Math.min(50, Math.max(1, Number(q.limit || 20)));
    const status = typeof q.status === 'string' && q.status !== 'ALL' ? q.status : undefined;
    const search = typeof q.search === 'string' ? q.search.trim() : '';
    const dateFrom = typeof q.dateFrom === 'string' && q.dateFrom ? new Date(q.dateFrom) : undefined;
    const dateTo = typeof q.dateTo === 'string' && q.dateTo ? new Date(q.dateTo) : undefined;

    const where: Prisma.OrderWhereInput = {};
    if (!isStaff) {
      where.userId = user.id;
    }
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { customerName: { contains: search } },
        { customerPhone: { contains: search } },
        { customerEmail: { contains: search } },
      ];
    }
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom ? { gte: dateFrom } : {}),
        ...(dateTo ? { lte: new Date(dateTo.getTime() + 86400000 - 1) } : {}),
      };
    }

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      }),
    ]);

    return ok(res, {
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return serverError(res, err);
  }
}

async function handleCreateOrder(req: VercelRequest, res: VercelResponse) {
  if (!checkRateLimit(req, 'create-order', 15, 60_000)) {
    return badRequest(res, 'Too many checkout requests. Please wait a moment.');
  }

  try {
    const parsed = checkoutInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Please check all required checkout fields', parsed.error.flatten());
    }

    const data = parsed.data;
    const user = await getAuthUser(req);
    const cart = await resolveCart(req, res);

    // Use explicit items if provided, otherwise use server cart items
    const requestedItems =
      data.items && data.items.length > 0
        ? data.items
        : cart.items.map((ci) => ({
            productId: ci.productId,
            variantId: ci.variantId,
            quantity: ci.quantity,
          }));

    if (requestedItems.length === 0) {
      return badRequest(res, 'Your shopping cart is empty');
    }

    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const lineItems: Array<{
        productId: number;
        variantId: number | null;
        productName: string;
        variantLabel: string | null;
        sku: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const reqItem of requestedItems) {
        const product = await tx.product.findUnique({
          where: { id: reqItem.productId },
          include: { translations: true, variants: true },
        });
        if (!product || product.status !== 'PUBLISHED') {
          throw new Error('One or more products are no longer available');
        }

        const variant = reqItem.variantId
          ? product.variants.find((v) => v.id === reqItem.variantId)
          : product.variants.find((v) => v.isDefault) || product.variants[0];

        if (!variant) {
          throw new Error(`Selected variation not found for product ${product.sku}`);
        }
        if (variant.stockQuantity < reqItem.quantity) {
          const enName = product.translations.find((t) => t.locale === 'en')?.name || product.sku;
          throw new Error(`Insufficient stock for ${enName} (${variant.stockQuantity} left)`);
        }

        const unitPrice = Number(variant.salePrice ?? variant.price);
        const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
        subtotal += lineTotal;

        const enName = product.translations.find((t) => t.locale === 'en')?.name || product.sku;
        const variantLabel = [variant.size, variant.colorNameEn].filter(Boolean).join(' / ') || null;

        lineItems.push({
          productId: product.id,
          variantId: variant.id,
          productName: enName,
          variantLabel,
          sku: variant.sku,
          unitPrice,
          quantity: reqItem.quantity,
          lineTotal,
        });
      }

      // Validate Coupon if provided
      let discountAmount = 0;
      let appliedCouponId: number | null = null;
      let appliedCouponCode: string | null = null;

      if (data.couponCode && data.couponCode.trim()) {
        const code = data.couponCode.trim().toUpperCase();
        const coupon = await tx.coupon.findUnique({ where: { code } });
        const now = new Date();

        if (!coupon || !coupon.isActive) {
          throw new Error('Invalid or inactive coupon code');
        }
        if (coupon.startsAt && coupon.startsAt > now) {
          throw new Error('This coupon is not active yet');
        }
        if (coupon.expiresAt && coupon.expiresAt < now) {
          throw new Error('This coupon has expired');
        }
        if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
          throw new Error('This coupon has reached its usage limit');
        }
        if (coupon.minOrderAmount && subtotal < Number(coupon.minOrderAmount)) {
          throw new Error(`Minimum order of ${coupon.minOrderAmount} EGP required for this coupon`);
        }

        if (coupon.perUserLimit && (user || data.customerEmail)) {
          const userCount = await tx.couponUsage.count({
            where: {
              couponId: coupon.id,
              OR: [
                ...(user ? [{ userId: user.id }] : []),
                ...(data.customerEmail ? [{ email: data.customerEmail.toLowerCase() }] : []),
              ],
            },
          });
          if (userCount >= coupon.perUserLimit) {
            throw new Error('You have already reached the usage limit for this coupon');
          }
        }

        if (coupon.discountType === 'PERCENTAGE') {
          discountAmount = (subtotal * Number(coupon.discountValue)) / 100;
          if (coupon.maxDiscount && discountAmount > Number(coupon.maxDiscount)) {
            discountAmount = Number(coupon.maxDiscount);
          }
        } else {
          discountAmount = Number(coupon.discountValue);
        }
        discountAmount = Math.min(subtotal, Number(discountAmount.toFixed(2)));
        appliedCouponId = coupon.id;
        appliedCouponCode = coupon.code;
      }

      // Calculate shipping fee
      const zone = await tx.shippingZone.findFirst({
        where: {
          isActive: true,
          governorate: { contains: data.governorate },
        },
      });
      const freeThresholdSetting = await tx.storeSetting.findUnique({
        where: { key: 'free_shipping_threshold' },
      });
      const defaultFeeSetting = await tx.storeSetting.findUnique({
        where: { key: 'default_shipping_fee' },
      });

      const baseFee = zone ? Number(zone.baseFee) : Number(defaultFeeSetting?.value || 65);
      const freeThreshold = zone?.freeAbove
        ? Number(zone.freeAbove)
        : Number(freeThresholdSetting?.value || 3000);

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shippingFee = discountedSubtotal >= freeThreshold ? 0 : baseFee;
      const total = Number((discountedSubtotal + shippingFee).toFixed(2));

      // Generate unique order number
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `HS-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${randomSuffix}`;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          customerName: data.customerName.trim(),
          customerPhone: data.customerPhone.trim(),
          customerEmail: data.customerEmail?.trim().toLowerCase() || null,
          governorate: data.governorate.trim(),
          city: data.city.trim(),
          detailedAddress: data.detailedAddress.trim(),
          orderNotes: data.orderNotes?.trim() || null,
          status: 'PENDING',
          paymentMethod: data.paymentMethod,
          paymentStatus: 'UNPAID',
          subtotal,
          discountAmount,
          shippingFee,
          taxAmount: 0,
          total,
          couponId: appliedCouponId,
          couponCode: appliedCouponCode,
          items: { create: lineItems },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: 'PENDING',
              note: 'Order placed via storefront',
              changedById: user?.id ?? null,
            },
          },
          payments: {
            create: {
              method: data.paymentMethod,
              amount: total,
              currency: 'EGP',
              status: 'PENDING',
            },
          },
        },
        include: { items: true },
      });

      // Record coupon usage
      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: appliedCouponId,
            userId: user?.id ?? null,
            orderId: createdOrder.id,
            email: data.customerEmail?.trim().toLowerCase() || null,
          },
        });
      }

      // Deduct stock safely inside transaction
      await deductOrderStockTx(tx, createdOrder.id, user?.id ?? null);

      // Clear server cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return tx.order.findUnique({
        where: { id: createdOrder.id },
        include: { items: true, statusHistory: true },
      });
    });

    return created(res, { order });
  } catch (err) {
    if (err instanceof Error) {
      return badRequest(res, err.message);
    }
    return serverError(res, err);
  }
}
