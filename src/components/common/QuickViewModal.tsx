import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, Star, X } from 'lucide-react';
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

  if (!product) return null;

  const activeVariant =
    product.variants?.find((v) => v.id === selectedVariantId) ||
    product.variants?.find((v) => v.isDefault) ||
    product.variants?.[0] ||
    null;

  const name = getLocalizedText(product.translations, locale, 'name');
  const shortDesc = getLocalizedText(product.translations, locale, 'shortDescription');
  const imageUrl = product.images?.[0]?.url || '/images/products/bedsheet-set.jpg';

  const price = Number(activeVariant?.price ?? product.regularPrice);
  const sale = activeVariant?.salePrice
    ? Number(activeVariant.salePrice)
    : product.salePrice
      ? Number(product.salePrice)
      : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 end-4 z-10 w-9 h-9 rounded-full bg-white/90 text-[#282522] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="bg-[#F8F5EF] aspect-square md:aspect-auto">
            <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1 font-semibold text-[#282522]">
                  <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                  {Number(product.ratingAvg).toFixed(1)}
                </span>
                <span>•</span>
                <span>{t.product.sku}: {activeVariant?.sku || product.sku}</span>
              </div>

              <h3 className="text-xl font-bold text-[#0D1B4C]">{name}</h3>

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

              <p className="text-sm text-[#282522]/75 leading-relaxed">{shortDesc}</p>

              {product.variants?.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    {t.product.selectSize} / {t.product.selectColor}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const active = activeVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 ${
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
                            {v.size} {locale === 'ar' ? v.colorNameAr : v.colorNameEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-[#EEE6D9]">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#C8B79E]/60 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3 py-2 text-sm font-bold hover:bg-[#F8F5EF]"
                  >
                    -
                  </button>
                  <span className="px-3 py-2 text-sm font-semibold min-w-[2.5rem] text-center">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) => Math.min(activeVariant?.stockQuantity ?? 99, q + 1))
                    }
                    className="px-3 py-2 text-sm font-bold hover:bg-[#F8F5EF]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={(activeVariant?.stockQuantity ?? 0) === 0}
                  onClick={async () => {
                    const ok = await addItem(product, activeVariant, qty);
                    if (ok) onClose();
                  }}
                  className="flex-1 py-2.5 px-5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
                  <span>{t.shop.addToCart}</span>
                </button>
              </div>

              <Link
                to={`/product/${product.slug}`}
                onClick={onClose}
                className="block text-center text-xs font-semibold text-[#0D1B4C] hover:text-[#D99B26] underline"
              >
                {locale === 'ar' ? 'عرض كافة التفاصيل' : 'View Full Product Details'}
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
