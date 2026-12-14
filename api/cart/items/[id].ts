import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../../_lib/prisma.js';
import { resolveCart } from '../index.js';
import { ok, badRequest, notFound, methodNotAllowed, serverError } from '../../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id);
  if (!Number.isInteger(id)) return badRequest(res, 'Invalid cart item ID');

  try {
    const cart = await resolveCart(req, res);
    const item = await prisma.cartItem.findFirst({
      where: { id, cartId: cart.id },
      include: { variant: true },
    });
    if (!item) return notFound(res, 'Cart item not found');

    if (req.method === 'PUT') {
      const quantity = Number(req.body?.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return badRequest(res, 'Quantity must be between 1 and 99');
      }
      if (item.variant && quantity > item.variant.stockQuantity) {
        return badRequest(
          res,
          `Only ${item.variant.stockQuantity} units available in stock`
        );
      }
      await prisma.cartItem.update({ where: { id }, data: { quantity } });
      const updatedCart = await resolveCart(req, res);
      return ok(res, { cart: updatedCart });
    }

    if (req.method === 'DELETE') {
      await prisma.cartItem.delete({ where: { id } });
      const updatedCart = await resolveCart(req, res);
      return ok(res, { cart: updatedCart });
    }

    return methodNotAllowed(res, ['PUT', 'DELETE']);
  } catch (err) {
    return serverError(res, err);
  }
}
