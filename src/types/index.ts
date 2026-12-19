export type Locale = 'en' | 'ar';

export interface TranslationRecord {
  locale: string;
  name: string;
  description?: string | null;
  shortDescription?: string | null;
  fullDescription?: string | null;
  specifications?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface Category {
  id: number;
  slug: string;
  parentId: number | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  translations: TranslationRecord[];
  children?: Category[];
  _count?: { products?: number; subProducts?: number };
}

export interface ProductImage {
  id: number;
  productId: number;
  url: string;
  altText: string | null;
  sortOrder: number;
  isFeatured: boolean;
}

export interface ProductVariant {
  id: number;
  productId: number;
  sku: string;
  size: string | null;
  colorNameEn: string | null;
  colorNameAr: string | null;
  colorHex: string | null;
  price: number | string;
  salePrice: number | string | null;
  imageUrl?: string | null;
  stockQuantity: number;
  isDefault: boolean;
}

export interface Review {
  id: number;
  productId?: number | null;
  authorName: string;
  rating: number;
  comment: string;
  source?: string;
  sourceUrl?: string | null;
  reviewDate?: string | null;
  showOnHome?: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  product?: Product | null;
}

export interface HotelPartner {
  id: number;
  name: string;
  slug: string;
  imageUrl: string;
  location: string | null;
  description: string | null;
  websiteUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HotelManufacturingAttachment {
  id: number;
  requestId: number;
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  sizeBytes: number | null;
  createdAt: string;
}

export interface HotelManufacturingRequest {
  id: number;
  requestNumber: string;
  hotelName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  website: string | null;
  selectedCategories: string;
  selectedProducts: string;
  specifications: string | null;
  status: 'NEW' | 'UNDER_REVIEW' | 'QUOTATION_SENT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: HotelManufacturingAttachment[];
}

export interface HotelQuotationItem {
  id?: number;
  sortOrder?: number;
  name: string;
  description: string | null;
  quantity: number;
  unitPrice: number | string;
  discount: number | string;
  lineTotal: number | string;
  notes: string | null;
}

export interface HotelQuotationDeliveryLog {
  id: number;
  quotationId: number;
  channel: 'EMAIL' | 'WHATSAPP';
  recipient: string;
  subject: string | null;
  message: string | null;
  status: 'SENT' | 'FAILED' | 'OPENED_CHAT';
  errorMessage: string | null;
  createdAt: string;
}

export interface HotelQuotation {
  id: number;
  requestId: number;
  quotationNumber: string;
  revisionNumber: number;
  parentQuotationId: number | null;
  status: 'DRAFT' | 'READY_TO_SEND' | 'SENT' | 'VIEWED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  quotationDate: string;
  validUntil: string | null;
  currency: string;
  hotelName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  website: string | null;
  subtotal: number | string;
  discountTotal: number | string;
  additionalCharges: number | string;
  taxRate: number | string;
  taxAmount: number | string;
  grandTotal: number | string;
  paymentTerms: string | null;
  deliveryTerms: string | null;
  estimatedProductionTime: string | null;
  quotationValidity: string | null;
  specialConditions: string | null;
  additionalNotes: string | null;
  accessToken: string;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: HotelQuotationItem[];
  deliveryLogs: HotelQuotationDeliveryLog[];
  request?: { requestNumber: string };
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  barcode?: string | null;
  categoryId: number;
  subcategoryId?: number | null;
  regularPrice: number | string;
  salePrice: number | string | null;
  videoUrl?: string | null;
  status: 'PUBLISHED' | 'DRAFT';
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  ratingAvg: number | string;
  reviewCount: number;
  popularityScore: number;
  lowStockThreshold: number;
  translations: TranslationRecord[];
  images: ProductImage[];
  variants: ProductVariant[];
  category?: Category;
  subcategory?: Category | null;
  reviews?: Review[];
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  phone?: string | null;
  preferredLang: string;
  role: string;
  permissions: string[];
}

export interface CartItemLocal {
  productId: number;
  variantId: number | null;
  quantity: number;
  product: Product;
  variant: ProductVariant | null;
}

export interface OrderItem {
  id: number;
  productId: number;
  variantId: number | null;
  productName: string;
  variantLabel: string | null;
  sku: string;
  unitPrice: number | string;
  quantity: number;
  lineTotal: number | string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  governorate: string;
  city: string;
  detailedAddress: string;
  orderNotes?: string | null;
  internalNotes?: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number | string;
  discountAmount: number | string;
  shippingFee: number | string;
  total: number | string;
  couponCode?: string | null;
  createdAt: string;
  items: OrderItem[];
  statusHistory?: Array<{
    id: number;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

export interface Banner {
  id: number;
  placement: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string | null;
  subtitleAr: string | null;
  ctaTextEn: string | null;
  ctaTextAr: string | null;
  ctaLink: string | null;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Coupon {
  id: number;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number | string;
  minOrderAmount: number | string | null;
  maxDiscount: number | string | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
}
