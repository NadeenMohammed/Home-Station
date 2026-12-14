import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Prisma } from '@prisma/client';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  serverError,
} from '../_lib/http.js';
import { productInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const idParam = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!idParam) return badRequest(res, 'Product identifier is required');

  if (req.method === 'GET') {
    return handleGetProduct(idParam, res);
  }
  if (req.method === 'PUT') {
    return handleUpdateProduct(idParam, req, res);
  }
  if (req.method === 'DELETE') {
    return handleDeleteProduct(idParam, req, res);
  }
  return methodNotAllowed(res, ['GET', 'PUT', 'DELETE']);
}

async function handleGetProduct(idOrSlug: string, res: VercelResponse) {
  try {
    const numericId = Number(idOrSlug);
    const where = Number.isInteger(numericId) && numericId > 0
      ? { id: numericId }
      : { slug: idOrSlug };

    const product = await prisma.product.findFirst({
      where,
      include: {
        translations: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { isDefault: 'desc' } },
        category: { include: { translations: true } },
        subcategory: { include: { translations: true } },
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!product) return notFound(res, 'Product not found');

    const related = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        status: 'PUBLISHED',
      },
      take: 4,
      include: {
        translations: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { isDefault: 'desc' } },
      },
    });

    return ok(res, { product, related });
  } catch (err) {
    return serverError(res, err);
  }
}

async function handleUpdateProduct(idParam: string, req: VercelRequest, res: VercelResponse) {
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER'])) return forbidden(res);

    const id = Number(idParam);
    if (!Number.isInteger(id)) return badRequest(res, 'Invalid product ID');

    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: { include: { inventory: true } } },
    });
    if (!existing) return notFound(res, 'Product not found');

    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Invalid product payload', parsed.error.flatten());
    }
    const data = parsed.data;

    const batchOps: Prisma.PrismaPromise<unknown>[] = [
      prisma.product.update({
        where: { id },
        data: {
          slug: data.slug,
          sku: data.sku,
          barcode: data.barcode || null,
          categoryId: data.categoryId,
          subcategoryId: data.subcategoryId || null,
          regularPrice: data.regularPrice,
          salePrice: data.salePrice || null,
          videoUrl: data.videoUrl || null,
          status: data.status,
          isFeatured: data.isFeatured,
          isBestSeller: data.isBestSeller,
          isNewArrival: data.isNewArrival,
          lowStockThreshold: data.lowStockThreshold,
        },
      }),
      ...(['en', 'ar'] as const).map((locale) =>
        prisma.productTranslation.upsert({
          where: { productId_locale: { productId: id, locale } },
          update: {
            name: locale === 'en' ? data.nameEn : data.nameAr,
            shortDescription: locale === 'en' ? data.shortDescriptionEn || null : data.shortDescriptionAr || null,
            fullDescription: locale === 'en' ? data.fullDescriptionEn || null : data.fullDescriptionAr || null,
            specifications: locale === 'en' ? data.specificationsEn || null : data.specificationsAr || null,
            seoTitle: locale === 'en' ? data.seoTitleEn || data.nameEn : data.seoTitleAr || data.nameAr,
            seoDescription: locale === 'en' ? data.seoDescriptionEn || null : data.seoDescriptionAr || null,
          },
          create: {
            productId: id,
            locale,
            name: locale === 'en' ? data.nameEn : data.nameAr,
            shortDescription: locale === 'en' ? data.shortDescriptionEn || null : data.shortDescriptionAr || null,
            fullDescription: locale === 'en' ? data.fullDescriptionEn || null : data.fullDescriptionAr || null,
            specifications: locale === 'en' ? data.specificationsEn || null : data.specificationsAr || null,
          },
        })
      ),
      prisma.productImage.deleteMany({ where: { productId: id } }),
    ];

    if (data.images.length > 0) {
      batchOps.push(
        prisma.productImage.createMany({
          data: data.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            altText: img.altText || data.nameEn,
            sortOrder: img.sortOrder ?? idx,
            isFeatured: img.isFeatured || idx === 0,
          })),
        })
      );
    }

    const incomingIds = data.variants.filter((v) => v.id).map((v) => v.id as number);
    batchOps.push(
      prisma.productVariant.deleteMany({
        where: { productId: id, id: { notIn: incomingIds.length ? incomingIds : [-1] } },
      })
    );

    const newVariants: typeof data.variants = [];
    for (const v of data.variants) {
      if (v.id) {
        const prevVar = existing.variants.find((ev) => ev.id === v.id);
        batchOps.push(
          prisma.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              size: v.size || null,
              colorNameEn: v.colorNameEn || null,
              colorNameAr: v.colorNameAr || null,
              colorHex: v.colorHex || null,
              price: v.price,
              salePrice: v.salePrice || null,
              imageUrl: v.imageUrl || null,
              stockQuantity: v.stockQuantity,
              isDefault: v.isDefault,
            },
          })
        );

        if (prevVar && prevVar.inventory && prevVar.stockQuantity !== v.stockQuantity) {
          batchOps.push(
            prisma.inventory.update({
              where: { id: prevVar.inventory.id },
              data: { quantityOnHand: v.stockQuantity, lowStockThreshold: data.lowStockThreshold },
            }),
            prisma.inventoryMovement.create({
              data: {
                inventoryId: prevVar.inventory.id,
                changeAmount: v.stockQuantity - prevVar.stockQuantity,
                previousQty: prevVar.stockQuantity,
                newQty: v.stockQuantity,
                reason: 'ADMIN_ADJUSTMENT',
                referenceType: 'MANUAL',
                note: 'Updated from Product Editor',
                actorUserId: user.id,
              },
            })
          );
        }
      } else {
        newVariants.push(v);
      }
    }

    await prisma.$transaction(batchOps);

    if (newVariants.length > 0) {
      await prisma.$transaction(
        newVariants.map((v) =>
          prisma.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              size: v.size || null,
              colorNameEn: v.colorNameEn || null,
              colorNameAr: v.colorNameAr || null,
              colorHex: v.colorHex || null,
              price: v.price,
              salePrice: v.salePrice || null,
              imageUrl: v.imageUrl || null,
              stockQuantity: v.stockQuantity,
              isDefault: v.isDefault,
              inventory: {
                create: {
                  productId: id,
                  quantityOnHand: v.stockQuantity,
                  lowStockThreshold: data.lowStockThreshold,
                },
              },
            },
          })
        )
      );
    }

    const updated = await prisma.product.findUnique({
      where: { id },
      include: {
        translations: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
      },
    });

    await logAdminActivity(req, user.id, 'UPDATE_PRODUCT', 'PRODUCT', id, `Updated ${data.sku}`);
    return ok(res, { product: updated });
  } catch (err) {
    return serverError(res, err);
  }
}

async function handleDeleteProduct(idParam: string, req: VercelRequest, res: VercelResponse) {
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN'])) return forbidden(res);

    const id = Number(idParam);
    if (!Number.isInteger(id)) return badRequest(res, 'Invalid product ID');

    const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      // Archive as DRAFT instead of hard-deleting if orders reference it
      await prisma.product.update({ where: { id }, data: { status: 'DRAFT' } });
      await logAdminActivity(req, user.id, 'ARCHIVE_PRODUCT', 'PRODUCT', id, 'Archived product with existing orders');
      return ok(res, { archived: true, message: 'Product has existing orders so it was set to DRAFT.' });
    }

    await prisma.product.delete({ where: { id } });
    await logAdminActivity(req, user.id, 'DELETE_PRODUCT', 'PRODUCT', id);
    return ok(res, { deleted: true });
  } catch (err) {
    return serverError(res, err);
  }
}
