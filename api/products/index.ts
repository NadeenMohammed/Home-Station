import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Prisma } from '@prisma/client';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  forbidden,
  methodNotAllowed,
  serverError,
} from '../_lib/http.js';
import { productInputSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    return handleGetProducts(req, res);
  }
  if (req.method === 'POST') {
    return handleCreateProduct(req, res);
  }
  return methodNotAllowed(res, ['GET', 'POST']);
}

async function handleGetProducts(req: VercelRequest, res: VercelResponse) {
  try {
    const q = req.query;
    const page = Math.max(1, Number(q.page || 1));
    const limit = Math.min(50, Math.max(1, Number(q.limit || 12)));
    const search = typeof q.search === 'string' ? q.search.trim() : '';
    const category = typeof q.category === 'string' ? q.category.trim() : '';
    const subcategory = typeof q.subcategory === 'string' ? q.subcategory.trim() : '';
    const minPrice = q.minPrice ? Number(q.minPrice) : undefined;
    const maxPrice = q.maxPrice ? Number(q.maxPrice) : undefined;
    const color = typeof q.color === 'string' ? q.color.trim() : '';
    const size = typeof q.size === 'string' ? q.size.trim() : '';
    const inStock = q.inStock === 'true';
    const featured = q.featured === 'true';
    const bestSeller = q.bestSeller === 'true';
    const newArrival = q.newArrival === 'true';
    const onSale = q.sale === 'true';
    const includeDrafts = q.includeDrafts === 'true';
    const sort = typeof q.sort === 'string' ? q.sort : 'newest';

    // Only admins can see drafts
    let statusFilter: string | undefined = 'PUBLISHED';
    if (includeDrafts) {
      const user = await getAuthUser(req);
      if (user && hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER', 'ORDER_MANAGER'])) {
        statusFilter = typeof q.status === 'string' && q.status !== 'ALL' ? q.status : undefined;
      }
    }

    const where: Prisma.ProductWhereInput = {};
    if (statusFilter) where.status = statusFilter;
    if (featured) where.isFeatured = true;
    if (bestSeller) where.isBestSeller = true;
    if (newArrival) where.isNewArrival = true;
    if (onSale) where.salePrice = { not: null };

    if (category) {
      where.OR = [
        { category: { slug: category } },
        { subcategory: { slug: category } },
      ];
    }
    if (subcategory) {
      where.subcategory = { slug: subcategory };
    }

    if (search) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { sku: { contains: search } },
            { translations: { some: { name: { contains: search } } } },
            { translations: { some: { shortDescription: { contains: search } } } },
          ],
        },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.regularPrice = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    if (color || size || inStock) {
      where.variants = {
        some: {
          ...(color
            ? {
                OR: [
                  { colorNameEn: { contains: color } },
                  { colorNameAr: { contains: color } },
                ],
              }
            : {}),
          ...(size ? { size: { contains: size } } : {}),
          ...(inStock ? { stockQuantity: { gt: 0 } } : {}),
        },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { regularPrice: 'asc' };
    else if (sort === 'price_desc') orderBy = { regularPrice: 'desc' };
    else if (sort === 'popular') orderBy = { popularityScore: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          translations: true,
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { orderBy: { isDefault: 'desc' } },
          category: { include: { translations: true } },
          subcategory: { include: { translations: true } },
        },
      }),
    ]);

    return ok(res, {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
}

async function handleCreateProduct(req: VercelRequest, res: VercelResponse) {
  try {
    const user = await getAuthUser(req);
    if (!user) return unauthorized(res);
    if (!hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER'])) {
      return forbidden(res);
    }

    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Invalid product data', parsed.error.flatten());
    }

    const data = parsed.data;

    const existingSlug = await prisma.product.findUnique({ where: { slug: data.slug } });
    if (existingSlug) return badRequest(res, 'A product with this slug already exists');

    const existingSku = await prisma.product.findUnique({ where: { sku: data.sku } });
    if (existingSku) return badRequest(res, 'A product with this SKU already exists');

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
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
          translations: {
            create: [
              {
                locale: 'en',
                name: data.nameEn,
                shortDescription: data.shortDescriptionEn || null,
                fullDescription: data.fullDescriptionEn || null,
                specifications: data.specificationsEn || null,
                seoTitle: data.seoTitleEn || data.nameEn,
                seoDescription: data.seoDescriptionEn || data.shortDescriptionEn || null,
              },
              {
                locale: 'ar',
                name: data.nameAr,
                shortDescription: data.shortDescriptionAr || null,
                fullDescription: data.fullDescriptionAr || null,
                specifications: data.specificationsAr || null,
                seoTitle: data.seoTitleAr || data.nameAr,
                seoDescription: data.seoDescriptionAr || data.shortDescriptionAr || null,
              },
            ],
          },
          images: {
            create: data.images.map((img, idx) => ({
              url: img.url,
              altText: img.altText || data.nameEn,
              sortOrder: img.sortOrder ?? idx,
              isFeatured: img.isFeatured || idx === 0,
            })),
          },
        },
      });

      for (const v of data.variants) {
        const variant = await tx.productVariant.create({
          data: {
            productId: p.id,
            sku: v.sku,
            size: v.size || null,
            colorNameEn: v.colorNameEn || null,
            colorNameAr: v.colorNameAr || null,
            colorHex: v.colorHex || null,
            price: v.price,
            salePrice: v.salePrice || null,
            stockQuantity: v.stockQuantity,
            isDefault: v.isDefault,
          },
        });

        const inv = await tx.inventory.create({
          data: {
            productId: p.id,
            variantId: variant.id,
            quantityOnHand: v.stockQuantity,
            lowStockThreshold: data.lowStockThreshold,
          },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            changeAmount: v.stockQuantity,
            previousQty: 0,
            newQty: v.stockQuantity,
            reason: 'INITIAL_STOCK',
            referenceType: 'MANUAL',
            note: 'Created with product',
            actorUserId: user.id,
          },
        });
      }

      return tx.product.findUnique({
        where: { id: p.id },
        include: {
          translations: true,
          images: true,
          variants: true,
          category: { include: { translations: true } },
        },
      });
    });

    await logAdminActivity(req, user.id, 'CREATE_PRODUCT', 'PRODUCT', product?.id, `Created ${data.sku}`);
    return created(res, { product });
  } catch (err) {
    return serverError(res, err);
  }
}
