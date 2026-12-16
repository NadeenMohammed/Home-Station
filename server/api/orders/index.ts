import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Prisma } from '@prisma/client';
import { prisma } from '../_lib/prisma.js';
import { loadPaymobConfig } from '../_lib/paymob.js';
import { getAuthUser, hasRole } from '../_lib/auth.js';
import { resolveCart } from '../cart/index.js';
import { sendOrderEmails, type OrderEmailPayload } from '../_lib/email.js';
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

    const productIds = Array.from(new Set(requestedItems.map((i) => i.productId)));
    const trimmedCoupon = data.couponCode?.trim().toUpperCase() || '';

    const [products, coupon, allZones, settingsRows] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: productIds } },
        include: {
          translations: true,
          variants: { include: { inventory: true } },
        },
      }),
      trimmedCoupon ? prisma.coupon.findUnique({ where: { code: trimmedCoupon } }) : Promise.resolve(null),
      prisma.shippingZone.findMany({ where: { isActive: true } }),
      prisma.storeSetting.findMany({
        where: { key: { in: ['free_shipping_threshold', 'default_shipping_fee'] } },
      }),
    ]);

    const govLower = data.governorate.trim().toLowerCase();
    const zone =
      allZones.find((z) => z.governorate.toLowerCase() === govLower) ||
      allZones.find((z) => z.governorate.toLowerCase().includes('other'));
    if (allZones.length > 0 && !zone) {
      return badRequest(res, `Delivery is currently unavailable for "${data.governorate}"`);
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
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
    const variantDeductions = new Map<
      number,
      { prevQty: number; quantity: number; inventoryId: number | null; sku: string; productName: string }
    >();

    for (const reqItem of requestedItems) {
      const product = productMap.get(reqItem.productId);
      if (!product || product.status !== 'PUBLISHED') {
        return badRequest(res, 'One or more products are no longer available');
      }

      const variant = reqItem.variantId
        ? product.variants.find((v) => v.id === reqItem.variantId)
        : product.variants.find((v) => v.isDefault) || product.variants[0];

      if (!variant) {
        return badRequest(res, `Selected variation not found for product ${product.sku}`);
      }

      const enName = product.translations.find((t) => t.locale === 'en')?.name || product.sku;
      const existingDeduction = variantDeductions.get(variant.id);
      const totalRequestedForVariant = (existingDeduction?.quantity || 0) + reqItem.quantity;

      if (variant.stockQuantity < totalRequestedForVariant) {
        return badRequest(res, `Insufficient stock for ${enName} (${variant.stockQuantity} left)`);
      }

      variantDeductions.set(variant.id, {
        prevQty: variant.stockQuantity,
        quantity: totalRequestedForVariant,
        inventoryId: variant.inventory?.id ?? null,
        sku: variant.sku,
        productName: enName,
      });

      const unitPrice = Number(variant.salePrice ?? variant.price);
      const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
      subtotal += lineTotal;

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

    if (trimmedCoupon) {
      const now = new Date();
      if (!coupon || !coupon.isActive) {
        return badRequest(res, 'Invalid or inactive coupon code');
      }
      if (coupon.startsAt && coupon.startsAt > now) {
        return badRequest(res, 'This coupon is not active yet');
      }
      if (coupon.expiresAt && coupon.expiresAt < now) {
        return badRequest(res, 'This coupon has expired');
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return badRequest(res, 'This coupon has reached its usage limit');
      }
      if (coupon.minOrderAmount && subtotal < Number(coupon.minOrderAmount)) {
        return badRequest(res, `Minimum order of ${coupon.minOrderAmount} EGP required for this coupon`);
      }

      if (coupon.perUserLimit && (user || data.customerEmail)) {
        const userCount = await prisma.couponUsage.count({
          where: {
            couponId: coupon.id,
            OR: [
              ...(user ? [{ userId: user.id }] : []),
              ...(data.customerEmail ? [{ email: data.customerEmail.toLowerCase() }] : []),
            ],
          },
        });
        if (userCount >= coupon.perUserLimit) {
          return badRequest(res, 'You have already reached the usage limit for this coupon');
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

    const freeThresholdSetting = settingsRows.find((s) => s.key === 'free_shipping_threshold');
    const defaultFeeSetting = settingsRows.find((s) => s.key === 'default_shipping_fee');
    const baseFee = zone ? Number(zone.baseFee) : Number(defaultFeeSetting?.value || 65);
    const freeThreshold = zone?.freeAbove
      ? Number(zone.freeAbove)
      : Number(freeThresholdSetting?.value || 3000);

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const shippingFee = discountedSubtotal >= freeThreshold ? 0 : baseFee;
    const total = Number((discountedSubtotal + shippingFee).toFixed(2));

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `HS-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${randomSuffix}`;

    if (data.paymentMethod === 'COD') {
      const codSetting = await prisma.storeSetting.findUnique({ where: { key: 'cod_enabled' } });
      if (codSetting?.value === 'false') {
        return badRequest(res, 'Cash on Delivery is currently disabled.');
      }
    }

    if (data.paymentMethod === 'BANK_TRANSFER') {
      const bankSetting = await prisma.storeSetting.findUnique({
        where: { key: 'bank_transfer_enabled' },
      });
      if (bankSetting?.value === 'false') {
        return badRequest(res, 'Bank Transfer is currently disabled.');
      }
    }

    if (data.paymentMethod === 'PAYMOB') {
      const paymobCfg = await loadPaymobConfig();
      if (!paymobCfg.ready) {
        return badRequest(res, 'Paymob online payment is not enabled yet.');
      }
    }

    const batchOps: Prisma.PrismaPromise<unknown>[] = [
      prisma.order.create({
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
          paymentStatus: data.paymentMethod === 'PAYMOB' ? 'PENDING_PAYMENT' : 'UNPAID',
          stockDeducted: true,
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
        include: { items: true, statusHistory: true },
      }),
    ];

    for (const [variantId, info] of variantDeductions.entries()) {
      const newQty = info.prevQty - info.quantity;
      batchOps.push(
        prisma.productVariant.update({
          where: { id: variantId },
          data: { stockQuantity: { decrement: info.quantity } },
        })
      );
      if (info.inventoryId) {
        batchOps.push(
          prisma.inventory.update({
            where: { id: info.inventoryId },
            data: { quantityOnHand: { decrement: info.quantity } },
          }),
          prisma.inventoryMovement.create({
            data: {
              inventoryId: info.inventoryId,
              changeAmount: -info.quantity,
              previousQty: info.prevQty,
              newQty,
              reason: 'ORDER_DEDUCTION',
              referenceType: 'ORDER',
              referenceId: orderNumber,
              note: `Deducted for order ${orderNumber}`,
              actorUserId: user?.id ?? null,
            },
          })
        );
      }
    }

    if (appliedCouponId) {
      batchOps.push(
        prisma.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        })
      );
    }

    batchOps.push(prisma.cartItem.deleteMany({ where: { cartId: cart.id } }));

    const [createdOrder] = await prisma.$transaction(batchOps);
    const order = createdOrder as { id: number };

    if (appliedCouponId) {
      await prisma.couponUsage.create({
        data: {
          couponId: appliedCouponId,
          userId: user?.id ?? null,
          orderId: order.id,
          email: data.customerEmail?.trim().toLowerCase() || null,
        },
      });
    }

    try {
      await sendOrderEmails(createdOrder as OrderEmailPayload);
    } catch (emailErr) {
      console.error('[Order Email Error]', emailErr);
    }

    return created(res, { order: createdOrder });
  } catch (err) {
    if (err instanceof Error) {
      return badRequest(res, err.message);
    }
    return serverError(res, err);
  }
}
