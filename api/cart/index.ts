import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, getOrCreateSessionId } from '../_lib/auth.js';
import { ok, methodNotAllowed, serverError } from '../_lib/http.js';

export async function resolveCart(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  const sessionId = getOrCreateSessionId(req, res);

  if (user) {
    let cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                translations: true,
                images: { orderBy: { sortOrder: 'asc' } },
              },
            },
            variant: true,
          },
        },
      },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: user.id },
        include: {
          items: {
            include: {
              product: { include: { translations: true, images: true } },
              variant: true,
            },
          },
        },
      });
    }
    return cart;
  }

  let cart = await prisma.cart.findUnique({
    where: { sessionId },
    include: {
      items: {
        include: {
          product: {
            include: {
              translations: true,
              images: { orderBy: { sortOrder: 'asc' } },
            },
          },
          variant: true,
        },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { sessionId },
      include: {
        items: {
          include: {
            product: { include: { translations: true, images: true } },
            variant: true,
          },
        },
      },
    });
  }
  return cart;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const cart = await resolveCart(req, res);
    return ok(res, { cart });
  } catch (err) {
    return serverError(res, err);
  }
}
