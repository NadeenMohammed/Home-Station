import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();
  const { locale, t } = useLanguage();

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Slide-out Cart Sidebar */}
          <motion.aside
            initial={{ x: locale === 'ar' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: locale === 'ar' ? '-100%' : '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative z-10 w-full max-w-md bg-[#F8F5EF] h-full shadow-2xl flex flex-col border-s border-[#C8B79E]/40"
            aria-label={t.cart.title}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#0D1B4C] text-white flex items-center justify-between border-b-2 border-[#D99B26] shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#D99B26]" />
                <h2 className="font-bold text-base">
                  {t.cart.title} ({itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#EEE6D9] flex items-center justify-center text-[#0D1B4C]">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[#0D1B4C]">{t.cart.empty}</p>
                    <p className="text-xs text-neutral-500">
                      {locale === 'ar'
                        ? 'أضف منتجات لتظهر هنا فوراً.'
                        : 'Add products to see them here right away.'}
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    onClick={closeDrawer}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338]"
                  >
                    {t.cart.continueShopping}
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const name = getLocalizedText(item.product.translations, locale, 'name');
                  const unitPrice = Number(
                    item.variant?.salePrice ??
                      item.variant?.price ??
                      item.product.salePrice ??
                      item.product.regularPrice
                  );
                  const imageUrl =
                    item.product.images?.[0]?.url || '/uploads/products/aurelia-percale-sheet-set.webp';

                  return (
                    <div
                      key={`${item.productId}-${item.variantId ?? 'base'}`}
                      className="bg-white rounded-2xl p-3 border border-[#C8B79E]/35 shadow-xs flex gap-3"
                    >
                      <Link
                        to={`/product/${item.product.slug}`}
                        onClick={closeDrawer}
                        className="w-20 h-20 rounded-xl overflow-hidden bg-[#EEE6D9] shrink-0"
                      >
                        <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.product.slug}`}
                            onClick={closeDrawer}
                            className="font-bold text-sm text-[#0D1B4C] hover:text-[#D99B26] line-clamp-1"
                          >
                            {name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="p-1 text-neutral-400 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.variant && (
                          <p className="text-[11px] text-neutral-500">
                            {[
                              item.variant.size,
                              locale === 'ar' ? item.variant.colorNameAr : item.variant.colorNameEn,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-2">
                          <div className="inline-flex items-center rounded-lg border border-[#C8B79E]/60 bg-[#F8F5EF]">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              className="p-1.5 text-[#0D1B4C] disabled:opacity-40 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-[#0D1B4C]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity + 1)
                              }
                              className="p-1.5 text-[#0D1B4C] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="font-extrabold text-sm text-[#0D1B4C]">
                            {(unitPrice * item.quantity).toLocaleString()} {t.currency}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-4 sm:p-5 bg-white border-t border-[#C8B79E]/40 space-y-3 shrink-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-neutral-600">{t.cart.subtotal}</span>
                  <span className="font-extrabold text-lg text-[#0D1B4C]">
                    {subtotal.toLocaleString()} {t.currency}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="py-3 px-4 rounded-xl border border-[#0D1B4C] text-[#0D1B4C] font-bold text-xs sm:text-sm text-center hover:bg-[#EEE6D9] transition-colors"
                  >
                    {locale === 'ar' ? 'عرض السلة' : 'View Cart'}
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={closeDrawer}
                    className="py-3 px-4 rounded-xl bg-[#0D1B4C] text-white font-bold text-xs sm:text-sm text-center hover:bg-[#091338] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{t.cart.proceedCheckout}</span>
                    <ArrowRight className="w-4 h-4 text-[#D99B26] rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
