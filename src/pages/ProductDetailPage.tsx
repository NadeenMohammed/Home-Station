import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Heart, ShoppingBag, Star, Truck, ShieldCheck, ZoomIn } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';
import { ProductCard } from '../components/common/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useLanguage();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const thumbSliderRef = useRef<HTMLDivElement | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews'>('desc');

  // Review form
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => apiFetch<{ product: Product; related: Product[] }>(`/api/products/${slug}`),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const related = data?.related || [];

  // Track recently viewed in localStorage
  useEffect(() => {
    if (!product) return;
    try {
      const saved: Product[] = JSON.parse(localStorage.getItem('hs_recent') || '[]');
      const next = [product, ...saved.filter((p) => p.id !== product.id)].slice(0, 4);
      localStorage.setItem('hs_recent', JSON.stringify(next));
    } catch {
      // ignore
    }
  }, [product]);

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

  const activeVariant =
    product.variants?.find((v) => v.id === selectedVariantId) ||
    product.variants?.find((v) => v.isDefault) ||
    product.variants?.[0] ||
    null;

  const baseImages =
    product.images?.length > 0
      ? product.images
      : [{ id: 0, productId: product.id, url: '/images/products/bedsheet-set.jpg', altText: '', sortOrder: 0, isFeatured: true }];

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
  const shortDesc = getLocalizedText(product.translations, locale, 'shortDescription');
  const fullDesc = getLocalizedText(product.translations, locale, 'fullDescription');
  const specsRaw = getLocalizedText(product.translations, locale, 'specifications');
  let specsObj: Record<string, string> = {};
  try {
    if (specsRaw) specsObj = JSON.parse(specsRaw);
  } catch {
    specsObj = {};
  }

  const price = Number(activeVariant?.price ?? product.regularPrice);
  const sale = activeVariant?.salePrice
    ? Number(activeVariant.salePrice)
    : product.salePrice
      ? Number(product.salePrice)
      : null;
  const discountPct = sale && price > sale ? Math.round(((price - sale) / price) * 100) : 0;
  const stock = activeVariant?.stockQuantity ?? 0;

  let recentlyViewed: Product[] = [];
  try {
    recentlyViewed = (JSON.parse(localStorage.getItem('hs_recent') || '[]') as Product[]).filter(
      (p) => p.id !== product.id
    );
  } catch {
    recentlyViewed = [];
  }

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
      <nav className="text-xs text-neutral-500 flex items-center gap-2">
        <Link to="/" className="hover:text-[#0D1B4C]">{t.nav.home}</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#0D1B4C]">{t.nav.shop}</Link>
        <span>/</span>
        <span className="text-[#0D1B4C] font-semibold truncate">{name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-white border border-[#C8B79E]/35 group">
            <img
              src={activeImg.url}
              alt={name}
              onClick={() => setZoomed((z) => !z)}
              className={`w-full h-full object-cover cursor-zoom-in transition-transform duration-500 ${
                zoomed ? 'scale-150' : 'group-hover:scale-105'
              }`}
            />
            {discountPct > 0 && (
              <span className="absolute top-4 start-4 px-3 py-1 rounded-full bg-[#0D1B4C] text-white text-xs font-bold">
                {discountPct}% {t.shop.off}
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="absolute bottom-4 end-4 w-9 h-9 rounded-full bg-white/90 text-[#0D1B4C] flex items-center justify-center shadow"
              aria-label="Zoom"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx((i) => (i - 1 + images.length) % images.length);
                    setZoomed(false);
                  }}
                  className="absolute top-1/2 -translate-y-1/2 start-3 w-9 h-9 rounded-full bg-white/90 hover:bg-[#0D1B4C] text-[#0D1B4C] hover:text-white flex items-center justify-center shadow transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx((i) => (i + 1) % images.length);
                    setZoomed(false);
                  }}
                  className="absolute top-1/2 -translate-y-1/2 end-3 w-9 h-9 rounded-full bg-white/90 hover:bg-[#0D1B4C] text-[#0D1B4C] hover:text-white flex items-center justify-center shadow transition-colors"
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
                onClick={() =>
                  thumbSliderRef.current?.scrollBy({ left: -220, behavior: 'smooth' })
                }
                className="w-8 h-8 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] flex items-center justify-center shrink-0 shadow-sm hover:bg-[#EEE6D9]"
                aria-label="Scroll thumbnails left"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>

              <div
                ref={thumbSliderRef}
                className="flex gap-3 overflow-x-auto scroll-smooth no-scrollbar flex-1 py-1"
              >
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => {
                      setSelectedImageIdx(idx);
                      setZoomed(false);
                    }}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      idx === selectedImageIdx
                        ? 'border-[#0D1B4C] ring-2 ring-[#D99B26]/40'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  thumbSliderRef.current?.scrollBy({ left: 220, behavior: 'smooth' })
                }
                className="w-8 h-8 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] flex items-center justify-center shrink-0 shadow-sm hover:bg-[#EEE6D9]"
                aria-label="Scroll thumbnails right"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>

        {/* Info & Variant Selection */}
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-[#EEE6D9] text-[#0D1B4C] font-bold">
                {getLocalizedText(product.category?.translations, locale, 'name')}
              </span>
              <span className={`font-semibold ${stock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                {stock > 0 ? `${t.shop.inStock} (${stock} ${t.product.availableUnits})` : t.shop.outOfStock}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C] leading-tight">
              {name}
            </h1>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-4 h-4 fill-[#D99B26] text-[#D99B26]" />
                ))}
              </div>
              <span className="text-xs font-semibold text-neutral-600">
                {Number(product.ratingAvg).toFixed(1)} ({product.reviewCount} {t.product.reviews})
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#0D1B4C]">
              {(sale ?? price).toLocaleString()} {t.currency}
            </span>
            {sale && price > sale && (
              <span className="text-lg text-neutral-400 line-through">
                {price.toLocaleString()} {t.currency}
              </span>
            )}
          </div>

          <p className="text-sm text-[#282522]/80 leading-relaxed">{shortDesc}</p>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="space-y-3 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                {t.product.selectSize} / {t.product.selectColor}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const selected = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQty(1);
                        if (v.imageUrl) {
                          const matchIdx = images.findIndex((img) => img.url === v.imageUrl);
                          if (matchIdx >= 0) setSelectedImageIdx(matchIdx);
                        }
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-2 ${
                        selected
                          ? 'bg-[#0D1B4C] text-white border-[#0D1B4C] shadow-md'
                          : 'bg-white border-[#C8B79E] text-[#282522] hover:border-[#0D1B4C]'
                      }`}
                    >
                      {v.colorHex && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      <span>
                        {[v.size, locale === 'ar' ? v.colorNameAr : v.colorNameEn]
                          .filter(Boolean)
                          .join(' — ')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-3">
            <div className="flex items-center bg-white border border-[#C8B79E] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-4 py-3 font-bold hover:bg-[#EEE6D9]"
              >
                -
              </button>
              <span className="px-4 py-3 font-bold min-w-[3rem] text-center">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                className="px-4 py-3 font-bold hover:bg-[#EEE6D9]"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={stock === 0}
              onClick={() => addItem(product, activeVariant, qty)}
              className="flex-1 min-w-[160px] py-3.5 px-6 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
              <span>{t.shop.addToCart}</span>
            </button>

            <button
              type="button"
              disabled={stock === 0}
              onClick={async () => {
                const ok = await addItem(product, activeVariant, qty);
                if (ok) navigate('/checkout');
              }}
              className="py-3.5 px-6 rounded-xl bg-[#D99B26] hover:bg-[#E8B857] disabled:bg-neutral-300 text-[#0D1B4C] font-bold text-sm shadow transition-colors cursor-pointer"
            >
              {t.shop.buyNow}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`p-3.5 rounded-xl border transition-colors ${
                isWishlisted(product.id)
                  ? 'bg-[#0D1B4C] text-[#D99B26] border-[#0D1B4C]'
                  : 'bg-white border-[#C8B79E] text-[#0D1B4C] hover:bg-[#EEE6D9]'
              }`}
              aria-label="Wishlist"
            >
              <Heart className={`w-5 h-5 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="pt-4 border-t border-[#C8B79E]/40 text-xs text-neutral-600 space-y-2">
            <p><strong className="text-[#0D1B4C]">{t.product.sku}:</strong> {activeVariant?.sku || product.sku}</p>
            <div className="flex flex-wrap gap-5 pt-2">
              <span className="inline-flex items-center gap-1.5"><Truck className="w-4 h-4 text-[#D99B26]" /> {t.home.benefits.shippingTitle}</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-[#D99B26]" /> {t.home.benefits.cottonTitle}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description / Specifications / Reviews */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm">
        <div className="flex gap-6 border-b border-[#EEE6D9] mb-6 overflow-x-auto">
          {[
            { id: 'desc', label: t.product.description },
            { id: 'specs', label: t.product.specifications },
            { id: 'reviews', label: `${t.product.reviews} (${product.reviews?.length || 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'desc' | 'specs' | 'reviews')}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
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
          <div className="prose max-w-none text-sm text-[#282522]/85 leading-relaxed whitespace-pre-line">
            {fullDesc || shortDesc}
          </div>
        )}

        {activeTab === 'specs' && (
          <div className="overflow-hidden rounded-2xl border border-[#EEE6D9]">
            <table className="w-full text-sm">
              <thead className="bg-[#0D1B4C] text-white">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'الميزة' : 'Feature'}</th>
                  <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'التفاصيل' : 'Detail'}</th>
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
                className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338]"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#0D1B4C]">{t.product.recentlyViewed}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewed.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
