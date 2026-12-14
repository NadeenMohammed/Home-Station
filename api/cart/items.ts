import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { resolveCart } from './index.js';
import { ok, badRequest, notFound, methodNotAllowed, serverError } from '../_lib/http.js';
import { cartItemInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const parsed = cartItemInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Invalid cart item payload', parsed.error.flatten());
    }

    const { productId, variantId, quantity } = parsed.data;
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
    if (!product || product.status !== 'PUBLISHED') {
      return notFound(res, 'Product not available');
    }

    const chosenVariant = variantId
      ? product.variants.find((v) => v.id === variantId)
      : product.variants.find((v) => v.isDefault) || product.variants[0];

    if (!chosenVariant) {
      return badRequest(res, 'Product variant not found');
    }

    const cart = await resolveCart(req, res);
    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId, variantId: chosenVariant.id },
    });

    const targetQty = (existingItem?.quantity || 0) + quantity;
    if (targetQty > chosenVariant.stockQuantity) {
      return badRequest(
        res,
        `Requested quantity exceeds available stock (${chosenVariant.stockQuantity} available)`
      );
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: targetQty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: chosenVariant.id,
          quantity,
        },
      });
    }

    const updatedCart = await resolveCart(req, res);
    return ok(res, { cart: updatedCart });
  } catch (err) {
    return serverError(res, err);
  }
}
