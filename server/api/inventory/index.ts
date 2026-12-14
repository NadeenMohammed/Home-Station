import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const [inventories, movements] = await Promise.all([
        prisma.inventory.findMany({
          include: {
            product: { include: { translations: true } },
            variant: true,
          },
          orderBy: { quantityOnHand: 'asc' },
        }),
        prisma.inventoryMovement.findMany({
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: {
            actor: { select: { name: true } },
            inventory: {
              include: {
                variant: { select: { sku: true, size: true, colorNameEn: true } },
                product: { include: { translations: true } },
              },
            },
          },
        }),
      ]);
      return ok(res, { inventories, movements });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const { inventoryId, adjustment, newQuantity, note } = req.body || {};
      const invId = Number(inventoryId);
      if (!Number.isInteger(invId)) return badRequest(res, 'Valid inventoryId is required');

      const inv = await prisma.inventory.findUnique({ where: { id: invId } });
      if (!inv) return badRequest(res, 'Inventory record not found');

      const prevQty = inv.quantityOnHand;
      const targetQty =
        newQuantity !== undefined
          ? Math.max(0, Number(newQuantity))
          : Math.max(0, prevQty + Number(adjustment || 0));

      const changeAmount = targetQty - prevQty;

      const [updated] = await prisma.$transaction([
        prisma.inventory.update({
          where: { id: invId },
          data: { quantityOnHand: targetQty },
        }),
        ...(inv.variantId
          ? [
              prisma.productVariant.update({
                where: { id: inv.variantId },
                data: { stockQuantity: targetQty },
              }),
            ]
          : []),
        prisma.inventoryMovement.create({
          data: {
            inventoryId: invId,
            changeAmount,
            previousQty: prevQty,
            newQty: targetQty,
            reason: 'ADMIN_ADJUSTMENT',
            referenceType: 'MANUAL',
            note: note || 'Manual stock adjustment',
            actorUserId: user.id,
          },
        }),
      ]);

      await logAdminActivity(
        req,
        user.id,
        'ADJUST_INVENTORY',
        'INVENTORY',
        invId,
        `${prevQty} -> ${targetQty}`
      );
      return ok(res, { inventory: updated });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
