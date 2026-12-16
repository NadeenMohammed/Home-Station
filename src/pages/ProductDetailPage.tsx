import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useLanguage();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'shipping' | 'reviews'>('desc');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const thumbSliderRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: () => apiFetch<{ product: Product; related: Product[] }>(`/api/products/${slug}`),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const related = data?.related || [];

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedVariantId(null);
    setQty(1);
    setLightboxOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    const pName = getLocalizedText(product.translations, locale, 'name');
    const seoTitle =
      getLocalizedText(product.translations, locale, 'seoTitle') ||
      `${pName} | ${locale === 'ar' ? 'هوم ستيشن' : 'Home Station'}`;
    const seoDesc = getLocalizedText(product.translations, locale, 'seoDescription') || getLocalizedText(product.translations, locale, 'shortDescription');
    document.title = seoTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && seoDesc) metaDesc.setAttribute('content', seoDesc);

    try {
      const saved: Product[] = JSON.parse(localStorage.getItem('hs_recent') || '[]');
      const next = [product, ...saved.filter((p) => p.id !== product.id)].slice(0, 4);
      localStorage.setItem('hs_recent', JSON.stringify(next));
    } catch {
      // ignore
    }
  }, [product, locale]);

  useEffect(() => {
    if (!lightboxOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 animate-pulse grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-square bg-[#EEE6D9] rounded-3xl" />
        <div className="space-y-4">
          <div className="h-8 bg-[#EEE6D9] rounded w-3/4" />
          <div className="h-6 bg-[#EEE6D9] rounded w-1/3" />
          <div className="h-24 bg-[#EEE6D9] rounded" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-[#0D1B4C]">Product Not Found</h2>
        <Link to="/shop" className="inline-block px-6 py-3 rounded-xl bg-[#0D1B4C] text-white font-semibold">
          {t.cart.continueShopping}
        </Link>
      </div>
    );
  }

  const hasMultipleVariants = (product.variants?.length || 0) > 1;
  const activeVariant = hasMultipleVariants
    ? product.variants?.find((v) => v.id === selectedVariantId) || null
    : product.variants?.[0] || null;
  const needsVariantSelection = hasMultipleVariants && !activeVariant;

  const baseImages =
    product.images?.length > 0
      ? product.images
      : [
          {
            id: 0,
            productId: product.id,
            url: '/uploads/products/aurelia-percale-sheet-set.webp',
            altText: '',
            sortOrder: 0,
            isFeatured: true,
          },
        ];

  const variantImages = (product.variants || [])
    .filter((v) => v.imageUrl && !baseImages.some((img) => img.url === v.imageUrl))
    .map((v, idx) => ({
      id: -1000 - idx,
      productId: product.id,
      url: v.imageUrl as string,
      altText: [v.size, v.colorNameEn].filter(Boolean).join(' / '),
      sortOrder: baseImages.length + idx,
      isFeatured: false,
    }));

  const images = [...baseImages, ...variantImages];
  const activeImg = images[selectedImageIdx] || images[0];

  const name = getLocalizedText(product.translations, locale, 'name');
  const categoryName = getLocalizedText(product.category?.translations, locale, 'name');
  const shortDesc = getLocalizedText(product.translations, locale, 'shortDescription');
  const fullDesc = getLocalizedText(product.translations, locale, 'fullDescription');
  const specsRaw = getLocalizedText(product.translations, locale, 'specifications');
  let specsObj: Record<string, string> = {};
  try {
    if (specsRaw) specsObj = JSON.parse(specsRaw);
  } catch {
    specsObj = {};
  }

  const variantEffectivePrices = (product.variants || []).map((v) =>
    Number(v.salePrice ?? v.price)
  );
  const minVarPrice = variantEffectivePrices.length ? Math.min(...variantEffectivePrices) : 0;
  const maxVarPrice = variantEffectivePrices.length ? Math.max(...variantEffectivePrices) : 0;
  const hasPriceRange = needsVariantSelection && minVarPrice > 0 && maxVarPrice > minVarPrice;

  const price = Number(activeVariant?.price ?? product.regularPrice);
  const sale = activeVariant
    ? activeVariant.salePrice
      ? Number(activeVariant.salePrice)
      : null
    : product.salePrice
      ? Number(product.salePrice)
      : null;
  const discountPct = !hasPriceRange && sale && price > sale ? Math.round(((price - sale) / price) * 100) : 0;
  const stock = activeVariant
    ? activeVariant.stockQuantity
    : (product.variants || []).reduce((sum, v) => sum + v.stockQuantity, 0);
  const hasReviews = Number(product.reviewCount || 0) > 0;

  let recentlyViewed: Product[] = [];
  try {
    recentlyViewed = (JSON.parse(localStorage.getItem('hs_recent') || '[]') as Product[]).filter(
      (p) => p.id !== product.id
    );
  } catch {
    recentlyViewed = [];
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const handleAddToCart = async (goCheckout = false) => {
    if (needsVariantSelection) {
      showToast(
        locale === 'ar'
          ? 'يرجى اختيار المواصفات المطلوبة (المقاس / اللون) قبل الإضافة للسلة'
          : 'Please select a required option before adding to cart',
        'error'
      );
      return;
    }
    if (stock <= 0 || adding) return;
    setAdding(true);
    try {
      const ok = await addItem(product, activeVariant, qty);
      if (ok && goCheckout) navigate('/checkout');
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          authorName: reviewName,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      showToast(t.product.reviewSubmitted, 'success');
      setReviewName('');
      setReviewComment('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit review', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-[#0D1B4C]">{t.nav.home}</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#0D1B4C]">{t.nav.shop}</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[#0D1B4C]">
              {categoryName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#0D1B4C] font-semibold truncate max-w-[260px]">{name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Gallery (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onMouseEnter={() => setHoverZoom(true)}
            onMouseLeave={() => setHoverZoom(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setLightboxOpen(true)}
            className="relative aspect-square rounded-3xl overflow-hidden bg-white border border-[#C8B79E]/35 shadow-sm cursor-zoom-in group"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={activeImg.url}
                src={activeImg.url}
                alt={name}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.2 }}
                style={{
                  transformOrigin: zoomOrigin,
                  transform: hoverZoom ? 'scale(1.5)' : 'scale(1)',
                }}
                className="w-full h-full object-cover transition-transform duration-200 ease-out"
              />
            </AnimatePresence>

            {discountPct > 0 && (
              <span className="absolute top-4 start-4 px-3 py-1 rounded-full bg-[#0D1B4C] text-[#E8B857] text-xs font-extrabold shadow">
                -{discountPct}% {t.shop.off}
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="absolute bottom-4 end-4 w-10 h-10 rounded-full bg-white/95 text-[#0D1B4C] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
              aria-label="Open full-screen image viewer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIdx((i) => (i - 1 + images.length) % images.length);
                  }}
                  className="absolute top-1/2 -translate-y-1/2 start-3 w-9 h-9 rounded-full bg-white/90 hover:bg-[#0D1B4C] text-[#0D1B4C] hover:text-white flex items-center justify-center shadow transition-colors cursor-pointer"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIdx((i) => (i + 1) % images.length);
                  }}
                  className="absolute top-1/2 -translate-y-1/2 end-3 w-9 h-9 rounded-full bg-white/90 hover:bg-[#0D1B4C] text-[#0D1B4C] hover:text-white flex items-center justify-center shadow transition-colors cursor-pointer"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => thumbSliderRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                className="w-8 h-8 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] flex items-center justify-center shrink-0 shadow-xs hover:bg-[#EEE6D9] cursor-pointer"
                aria-label="Scroll thumbnails left"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>

              <div
                ref={thumbSliderRef}
                className="flex gap-3 overflow-x-auto scroll-smooth flex-1 py-1"
              >
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-[#0D1B4C] ring-2 ring-[#D99B26]/50 scale-[1.03]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt={`${name} thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => thumbSliderRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                className="w-8 h-8 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] flex items-center justify-center shrink-0 shadow-xs hover:bg-[#EEE6D9] cursor-pointer"
                aria-label="Scroll thumbnails right"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>

        {/* Info & Purchase Section (6 cols) */}
        <div className="lg:col-span-6 space-y-6 bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {categoryName && (
                <Link
                  to={`/shop?category=${product.category?.slug || ''}`}
                  className="px-3 py-1 rounded-full bg-[#EEE6D9] text-[#0D1B4C] font-bold hover:bg-[#D99B26]/25 transition-colors"
                >
                  {categoryName}
                </Link>
              )}
              <span
                className={`px-3 py-1 rounded-full font-bold ${
                  stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                }`}
              >
                {stock > 0
                  ? `${t.shop.inStock} (${stock} ${t.product.availableUnits})`
                  : t.shop.outOfStock}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0D1B4C] leading-tight">
              {name}
            </h1>

            {hasReviews && (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= Math.round(Number(product.ratingAvg))
                          ? 'fill-[#D99B26] text-[#D99B26]'
                          : 'text-neutral-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-bold text-neutral-600">
                  {Number(product.ratingAvg).toFixed(1)} ({product.reviewCount} {t.product.reviews})
                </span>
              </div>
            )}
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3 pb-4 border-b border-[#EEE6D9]">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#0D1B4C]">
              {hasPriceRange
                ? `${minVarPrice.toLocaleString()} – ${maxVarPrice.toLocaleString()} ${t.currency}`
                : `${(sale ?? price).toLocaleString()} ${t.currency}`}
            </span>
            {!hasPriceRange && sale && price > sale && (
              <>
                <span className="text-lg text-neutral-400 line-through">
                  {price.toLocaleString()} {t.currency}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                  {locale === 'ar' ? `وفر ${(price - sale).toLocaleString()} ج.م` : `Save ${(price - sale).toLocaleString()} EGP`}
                </span>
              </>
            )}
          </div>

          {shortDesc && (
            <p className="text-sm sm:text-[15px] text-[#282522]/85 leading-relaxed">{shortDesc}</p>
          )}

          {/* Variations */}
          {product.variants?.length > 0 && (
            <div className="space-y-3 pt-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                {t.product.selectSize} / {t.product.selectColor}{' '}
                {needsVariantSelection && (
                  <span className="text-rose-600 font-semibold normal-case ms-1">
                    ({locale === 'ar' ? 'مطلوب' : 'Required'})
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const selected = activeVariant?.id === v.id;
                  const unavailable = v.stockQuantity <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQty(1);
                        if (v.imageUrl) {
                          const matchIdx = images.findIndex((img) => img.url === v.imageUrl);
                          if (matchIdx >= 0) setSelectedImageIdx(matchIdx);
                        }
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selected
                          ? 'bg-[#0D1B4C] text-white border-[#0D1B4C] shadow-md'
                          : 'bg-[#F8F5EF] border-[#C8B79E] text-[#282522] hover:border-[#0D1B4C]'
                      }`}
                    >
                      {v.colorHex && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      <span>
                        {[v.size, locale === 'ar' ? v.colorNameAr : v.colorNameEn]
                          .filter(Boolean)
                          .join(' — ')}
                      </span>
                      {unavailable && (
                        <span className="text-[10px] opacity-75">
                          ({locale === 'ar' ? 'نفذ' : 'Out'})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center bg-[#F8F5EF] border border-[#C8B79E] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-4 py-3 font-bold hover:bg-[#EEE6D9] cursor-pointer"
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="px-4 py-3 font-bold min-w-[3rem] text-center">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                className="px-4 py-3 font-bold hover:bg-[#EEE6D9] cursor-pointer"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={stock === 0 || adding || needsVariantSelection}
              onClick={() => handleAddToCart(false)}
              className="flex-1 min-w-[150px] py-3.5 px-6 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {adding ? (
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
              )}
              <span>
                {stock === 0
                  ? t.shop.outOfStock
                  : needsVariantSelection
                    ? locale === 'ar'
                      ? 'اختر المواصفات أولاً'
                      : 'Select Option First'
                    : t.shop.addToCart}
              </span>
            </button>

            <button
              type="button"
              disabled={stock === 0 || adding}
              onClick={() => handleAddToCart(true)}
              className="py-3.5 px-6 rounded-xl bg-[#D99B26] hover:bg-[#E8B857] disabled:bg-neutral-300 text-[#0D1B4C] font-bold text-sm shadow transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {t.shop.buyNow}
            </button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                isWishlisted(product.id)
                  ? 'bg-[#0D1B4C] text-[#D99B26] border-[#0D1B4C]'
                  : 'bg-[#F8F5EF] border-[#C8B79E] text-[#0D1B4C] hover:bg-[#EEE6D9]'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-5 h-5 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
            </motion.button>
          </div>

          <div className="pt-4 border-t border-[#EEE6D9] text-xs text-neutral-600 space-y-2.5">
            <p>
              <strong className="text-[#0D1B4C]">{t.product.sku}:</strong>{' '}
              {activeVariant?.sku || product.sku}
            </p>
            <div className="flex flex-wrap gap-5">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#D99B26]" /> {t.home.benefits.shippingTitle}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#D99B26]" /> {t.home.benefits.cottonTitle}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description / Specifications / Shipping & Returns / Reviews */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm">
        <div className="flex gap-6 border-b border-[#EEE6D9] mb-6 overflow-x-auto">
          {[
            { id: 'desc', label: t.product.description },
            { id: 'specs', label: t.product.specifications },
            { id: 'shipping', label: locale === 'ar' ? 'الشحن والاسترجاع' : 'Shipping & Returns' },
            { id: 'reviews', label: `${t.product.reviews} (${product.reviews?.length || 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'desc' | 'specs' | 'shipping' | 'reviews')}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#0D1B4C] text-[#0D1B4C]'
                  : 'border-transparent text-neutral-400 hover:text-[#282522]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'desc' && (
          <div className="prose max-w-none text-sm sm:text-[15px] text-[#282522]/85 leading-relaxed whitespace-pre-line">
            {fullDesc || shortDesc}
          </div>
        )}

        {activeTab === 'specs' && (
          <div className="overflow-hidden rounded-2xl border border-[#EEE6D9]">
            {Object.keys(specsObj).length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-[#0D1B4C] text-white">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">
                      {locale === 'ar' ? 'الميزة' : 'Attribute'}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold">
                      {locale === 'ar' ? 'التفاصيل' : 'Specification'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEE6D9]">
                  {Object.entries(specsObj).map(([k, v]) => (
                    <tr key={k} className="even:bg-[#F8F5EF]/60">
                      <td className="py-3 px-4 font-semibold text-[#0D1B4C]">{k}</td>
                      <td className="py-3 px-4 text-[#282522]/85">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-6 text-sm text-neutral-500">
                {locale === 'ar' ? 'لا توجد مواصفات إضافية مسجلة.' : 'No additional specifications listed.'}
              </p>
            )}
          </div>
        )}

        {activeTab === 'shipping' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="p-5 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 space-y-2">
              <h3 className="font-bold text-[#0D1B4C] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#D99B26]" />
                <span>{t.footer.shippingPolicy}</span>
              </h3>
              <p className="text-neutral-600 leading-relaxed">
                {locale === 'ar'
                  ? 'يتم حساب رسوم الشحن حسب محافظتك في صفحة الدفع مع إمكانية الشحن المجاني عند تجاوز الحد المحدد وتتبع الطلب خطوة بخطوة.'
                  : 'Shipping fees are calculated automatically by governorate at Checkout, with free shipping on orders meeting the store threshold.'}
              </p>
              <Link to="/shipping-policy" className="inline-block text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26] underline">
                {locale === 'ar' ? 'اقرأ سياسة الشحن ←' : 'Read Shipping Policy →'}
              </Link>
            </div>
            <div className="p-5 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 space-y-2">
              <h3 className="font-bold text-[#0D1B4C] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#D99B26]" />
                <span>{t.footer.returnPolicy}</span>
              </h3>
              <p className="text-neutral-600 leading-relaxed">
                {locale === 'ar'
                  ? 'يمكن طلب الاسترجاع أو الاستبدال للمنتجات غير المستخدمة بتغليفها الأصلي أو في حال وجود تلف عند الاستلام.'
                  : 'Unused items in original packaging—or any damaged/incorrect deliveries—are eligible for return review via Customer Support.'}
              </p>
              <Link to="/return-policy" className="inline-block text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26] underline">
                {locale === 'ar' ? 'اقرأ سياسة الاسترجاع ←' : 'Read Return & Refund Policy →'}
              </Link>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              {product.reviews && product.reviews.length > 0 ? (
                product.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/30 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#0D1B4C]">{rev.authorName}</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#282522]/80">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-neutral-500">
                  {locale === 'ar' ? 'لا توجد تقييمات معتمدة بعد.' : 'No approved reviews yet.'}
                </p>
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 bg-[#F8F5EF] p-6 rounded-2xl border border-[#C8B79E]/30">
              <h4 className="font-bold text-base text-[#0D1B4C]">{t.product.writeReview}</h4>
              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder={t.product.yourName}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>{r} ★</option>
                ))}
              </select>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t.product.yourReview}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338] cursor-pointer"
              >
                {t.product.submitReview}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#0D1B4C]">{t.product.relatedProducts}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#0D1B4C]">{t.product.recentlyViewed}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Full-Screen Lightbox Viewer */}
      <AnimatePresence>
        {lightboxOpen && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 end-4 w-10 h-10 rounded-full bg-white/15 hover:bg-[#D99B26] text-white hover:text-[#0D1B4C] flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative max-w-4xl w-full flex items-center justify-center">
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedImageIdx((i) => (i - 1 + images.length) % images.length)}
                  className="absolute start-2 sm:-start-14 w-10 h-10 rounded-full bg-white/15 hover:bg-white text-white hover:text-[#0D1B4C] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6 rtl:rotate-180" />
                </button>
              )}

              <motion.img
                key={activeImg.url}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                src={activeImg.url}
                alt={name}
                className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl"
              />

              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSelectedImageIdx((i) => (i + 1) % images.length)}
                  className="absolute end-2 sm:-end-14 w-10 h-10 rounded-full bg-white/15 hover:bg-white text-white hover:text-[#0D1B4C] flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6 rtl:rotate-180" />
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 mt-5 overflow-x-auto max-w-full py-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === selectedImageIdx ? 'border-[#D99B26]' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </AnimatePresence>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
