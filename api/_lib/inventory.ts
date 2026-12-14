import type { Prisma } from '@prisma/client';

/**
 * Safely deducts stock for an order inside a Prisma transaction.
 * Prevents duplicate deductions by checking `order.stockDeducted`.
 */
export async function deductOrderStockTx(
  tx: Prisma.TransactionClient,
  orderId: number,
  actorUserId?: number | null
) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order || order.stockDeducted) return;

  for (const item of order.items) {
    if (item.variantId) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        include: { inventory: true },
      });
      if (!variant) {
        throw new Error(`Variant not found for SKU ${item.sku}`);
      }
      if (variant.stockQuantity < item.quantity) {
        throw new Error(`Insufficient stock for ${item.productName} (${item.sku})`);
      }

      const prevQty = variant.stockQuantity;
      const newQty = prevQty - item.quantity;

      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stockQuantity: newQty },
      });

      if (variant.inventory) {
        await tx.inventory.update({
          where: { id: variant.inventory.id },
          data: { quantityOnHand: newQty },
        });
        await tx.inventoryMovement.create({
          data: {
            inventoryId: variant.inventory.id,
            changeAmount: -item.quantity,
            previousQty: prevQty,
            newQty,
            reason: 'ORDER_DEDUCTION',
            referenceType: 'ORDER',
            referenceId: order.orderNumber,
            note: `Deducted for order ${order.orderNumber}`,
            actorUserId: actorUserId ?? null,
          },
        });
      }
    }
  }

  await tx.order.update({
    where: { id: order.id },
    data: { stockDeducted: true },
  });
}

/**
 * Safely restores stock when an order is cancelled or refunded,
 * only if stock was previously deducted.
 */
export async function restoreOrderStockTx(
  tx: Prisma.TransactionClient,
  orderId: number,
  actorUserId?: number | null
) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order || !order.stockDeducted) return;

  for (const item of order.items) {
    if (item.variantId) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        include: { inventory: true },
      });
      if (!variant) continue;

      const prevQty = variant.stockQuantity;
      const newQty = prevQty + item.quantity;

      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stockQuantity: newQty },
      });

      if (variant.inventory) {
        await tx.inventory.update({
          where: { id: variant.inventory.id },
          data: { quantityOnHand: newQty },
        });
        await tx.inventoryMovement.create({
          data: {
            inventoryId: variant.inventory.id,
            changeAmount: item.quantity,
            previousQty: prevQty,
            newQty,
            reason: 'ORDER_CANCEL_RESTORE',
            referenceType: 'ORDER',
            referenceId: order.orderNumber,
            note: `Restored from cancelled/refunded order ${order.orderNumber}`,
            actorUserId: actorUserId ?? null,
          },
        });
      }
    }
  }

  await tx.order.update({
    where: { id: order.id },
    data: { stockDeducted: false },
  });
}
