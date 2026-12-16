import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShoppingBag, Star, X } from 'lucide-react';
import type { Product } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useCart } from '../../contexts/CartContext';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { locale, t } = useLanguage();
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setSelectedVariantId(null);
    setQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  const hasMultipleVariants = (product?.variants?.length || 0) > 1;
  const activeVariant = hasMultipleVariants
    ? product?.variants?.find((v) => v.id === selectedVariantId) || null
    : product?.variants?.[0] || null;
  const needsVariantSelection = hasMultipleVariants && !activeVariant;

  const name = product ? getLocalizedText(product.translations, locale, 'name') : '';
  const shortDesc = product ? getLocalizedText(product.translations, locale, 'shortDescription') : '';
  const imageUrl =
    activeVariant?.imageUrl ||
    product?.images?.find((i) => i.isFeatured)?.url ||
    product?.images?.[0]?.url ||
    '/uploads/products/aurelia-percale-sheet-set.webp';

  const price = Number(activeVariant?.price ?? product?.regularPrice ?? 0);
  const sale = activeVariant?.salePrice
    ? Number(activeVariant.salePrice)
    : product?.salePrice
      ? Number(product.salePrice)
      : null;

  const stock = activeVariant
    ? activeVariant.stockQuantity
    : (product?.variants || []).reduce((sum, v) => sum + v.stockQuantity, 0);

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 end-4 z-10 w-9 h-9 rounded-full bg-white/95 text-[#282522] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow cursor-pointer transition-colors"
              aria-label="Close quick view"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-[#F8F5EF] aspect-square md:aspect-auto">
              <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  {Number(product.reviewCount || 0) > 0 && (
                    <>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#282522]">
                        <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                        {Number(product.ratingAvg).toFixed(1)} ({product.reviewCount})
                      </span>
                      <span>•</span>
                    </>
                  )}
                  <span>
                    {t.product.sku}: {activeVariant?.sku || product.sku}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0D1B4C]">{name}</h3>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-extrabold text-[#0D1B4C]">
                    {(sale ?? price).toLocaleString()} {t.currency}
                  </span>
                  {sale && price > sale && (
                    <span className="text-sm text-neutral-400 line-through">
                      {price.toLocaleString()} {t.currency}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#282522]/75 leading-relaxed line-clamp-3">{shortDesc}</p>

                {product.variants?.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      {t.product.selectSize} / {t.product.selectColor}
                      {needsVariantSelection && (
                        <span className="text-rose-600 ms-1.5 normal-case">
                          ({locale === 'ar' ? 'مطلوب' : 'Required'})
                        </span>
                      )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((v) => {
                        const active = activeVariant?.id === v.id;
                        const disabled = v.stockQuantity <= 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setSelectedVariantId(v.id);
                              setQty(1);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              active
                                ? 'border-[#0D1B4C] bg-[#0D1B4C] text-white'
                                : 'border-[#C8B79E]/60 bg-[#F8F5EF] text-[#282522] hover:border-[#0D1B4C]'
                            }`}
                          >
                            {v.colorHex && (
                              <span
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: v.colorHex }}
                              />
                            )}
                            <span>
                              {[v.size, locale === 'ar' ? v.colorNameAr : v.colorNameEn]
                                .filter(Boolean)
                                .join(' • ')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#EEE6D9]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-[#C8B79E]/60 rounded-xl overflow-hidden bg-[#F8F5EF]">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-2 text-sm font-bold hover:bg-[#EEE6D9] cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-3 py-2 text-sm font-bold min-w-[2.5rem] text-center">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                      className="px-3 py-2 text-sm font-bold hover:bg-[#EEE6D9] cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={stock === 0 || adding || needsVariantSelection}
                    onClick={async () => {
                      if (needsVariantSelection) return;
                      setAdding(true);
                      try {
                        const ok = await addItem(product, activeVariant, qty);
                        if (ok) onClose();
                      } finally {
                        setAdding(false);
                      }
                    }}
                    className="flex-1 py-2.5 px-5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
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
                            ? 'اختر المواصفات'
                            : 'Select Option'
                          : t.shop.addToCart}
                    </span>
                  </button>
                </div>

                <Link
                  to={`/product/${product.slug}`}
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl border border-[#C8B79E]/60 hover:border-[#0D1B4C] text-xs font-bold text-[#0D1B4C] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>{locale === 'ar' ? 'عرض كافة التفاصيل' : 'View Full Details'}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
