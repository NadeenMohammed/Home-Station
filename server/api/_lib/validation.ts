import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(8, 'Valid phone number is required').max(32).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  preferredLang: z.enum(['en', 'ar']).optional(),
});

export const categoryInputSchema = z.object({
  slug: z.string().min(2).max(150),
  parentId: z.number().int().positive().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  nameEn: z.string().min(1).max(150),
  nameAr: z.string().min(1).max(150),
  descriptionEn: z.string().nullable().optional(),
  descriptionAr: z.string().nullable().optional(),
});

export const productVariantInputSchema = z.object({
  id: z.number().int().positive().optional(),
  sku: z.string().min(2).max(100),
  size: z.string().max(80).nullable().optional(),
  colorNameEn: z.string().max(80).nullable().optional(),
  colorNameAr: z.string().max(80).nullable().optional(),
  colorHex: z.string().max(16).nullable().optional(),
  price: z.coerce.number().positive(),
  salePrice: z.coerce.number().positive().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  isDefault: z.boolean().default(false),
});

export const productImageInputSchema = z.object({
  url: z.string().min(1),
  altText: z.string().max(255).nullable().optional(),
  sortOrder: z.number().int().default(0),
  isFeatured: z.boolean().default(false),
});

export const productInputSchema = z.object({
  slug: z.string().min(2).max(191),
  sku: z.string().min(2).max(100),
  barcode: z.string().max(100).nullable().optional(),
  categoryId: z.coerce.number().int().positive(),
  subcategoryId: z.coerce.number().int().positive().nullable().optional(),
  regularPrice: z.coerce.number().positive(),
  salePrice: z.coerce.number().positive().nullable().optional(),
  videoUrl: z.string().max(500).nullable().optional(),
  status: z.enum(['PUBLISHED', 'DRAFT']).default('PUBLISHED'),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  nameEn: z.string().min(1).max(255),
  nameAr: z.string().min(1).max(255),
  shortDescriptionEn: z.string().nullable().optional(),
  shortDescriptionAr: z.string().nullable().optional(),
  fullDescriptionEn: z.string().nullable().optional(),
  fullDescriptionAr: z.string().nullable().optional(),
  specificationsEn: z.string().nullable().optional(),
  specificationsAr: z.string().nullable().optional(),
  seoTitleEn: z.string().max(255).nullable().optional(),
  seoTitleAr: z.string().max(255).nullable().optional(),
  seoDescriptionEn: z.string().max(500).nullable().optional(),
  seoDescriptionAr: z.string().max(500).nullable().optional(),
  images: z.array(productImageInputSchema).default([]),
  variants: z.array(productVariantInputSchema).min(1, 'At least one variant is required'),
});

export const cartItemInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  variantId: z.coerce.number().int().positive().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(99),
});

export const checkoutInputSchema = z.object({
  customerName: z.string().min(2, 'Full name is required').max(150),
  customerPhone: z
    .string()
    .min(8, 'Valid Egyptian or international phone number is required')
    .max(32),
  customerEmail: z.string().email('Valid email is required').optional().or(z.literal('')),
  governorate: z.string().min(2, 'Governorate is required').max(100),
  city: z.string().min(2, 'City is required').max(100),
  detailedAddress: z.string().min(5, 'Detailed address is required').max(1000),
  orderNotes: z.string().max(1000).optional(),
  paymentMethod: z.enum(['COD', 'BANK_TRANSFER', 'PAYMOB']).default('COD'),
  couponCode: z.string().max(50).optional(),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        variantId: z.coerce.number().int().positive().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(99),
      })
    )
    .optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
  ]),
  note: z.string().max(255).optional(),
  internalNotes: z.string().max(2000).optional(),
  paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']).optional(),
});

export const couponInputSchema = z.object({
  code: z.string().min(2).max(50).transform((s) => s.trim().toUpperCase()),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).nullable().optional(),
  maxDiscount: z.coerce.number().positive().nullable().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const reviewInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  authorName: z.string().min(2).max(120),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3).max(2000),
});

export const facebookReviewImportSchema = z.object({
  authorName: z.string().min(2).max(120),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z.string().min(3).max(2000),
  sourceUrl: z.string().url().max(500).optional().or(z.literal('')),
  reviewDate: z.string().max(60).optional().or(z.literal('')),
  productId: z.coerce.number().int().positive().nullable().optional(),
  showOnHome: z.boolean().default(true),
  status: z.enum(['APPROVED', 'PENDING']).default('APPROVED'),
});
