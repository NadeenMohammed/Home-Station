import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ExternalLink, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';

export function WishlistPage() {
  const { items, toggleWishlist } = useWishlist();
  const { addItem } = useCart();
  const { locale, t } = useLanguage();

  useEffect(() => {
    document.title =
      locale === 'ar' ? 'قائمة المفضلة | هوم ستيشن' : 'My Wishlist | Home Station';
  }, [locale]);

  return (
    <div className="bg-[#F8F5EF] min-h-[75vh]">
      {/* Header Banner */}
      <section className="bg-[#0D1B4C] text-white border-b-4 border-[#D99B26]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3">
            <nav
              aria-label="Breadcrumb"
              className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center gap-2"
            >
              <Link to="/" className="hover:text-white transition-colors">
                {t.nav.home}
              </Link>
              <span>/</span>
              <span className="text-white/85">{locale === 'ar' ? 'المفضلة' : 'MY WISHLIST'}</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {locale === 'ar' ? 'قائمة المفضلة' : 'My Wishlist'}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-xl">
              {locale === 'ar'
                ? 'احتفظ بقطعك المفضلة من المفروشات وأضفها إلى السلة في أي وقت.'
                : 'Your curated collection of saved Home Station bedding and home essentials.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-[#D99B26]/50 text-xs font-bold text-[#E8B857] self-start sm:self-end">
            <Heart className="w-4 h-4 fill-current" />
            <span>
              {items.length}{' '}
              {locale === 'ar' ? 'منتجات محفوظة' : items.length === 1 ? 'Saved Item' : 'Saved Items'}
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-3xl p-10 sm:p-16 text-center border border-[#C8B79E]/40 shadow-sm max-w-2xl mx-auto space-y-5"
          >
            <div className="w-20 h-20 rounded-full bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center mx-auto">
              <Heart className="w-9 h-9 text-[#D99B26]" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-[#0D1B4C]">
                {locale === 'ar' ? 'قائمة المفضلة فارغة' : 'Your Wishlist is Empty'}
              </h2>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                {locale === 'ar'
                  ? 'ابدأ بتصفح مجموعتنا واضغط على أيقونة القلب لحفظ المنتجات التي تعجبك هنا.'
                  : 'Explore our bedding and home textile collections and tap the heart icon to save your favorites here.'}
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm shadow-md transition-colors"
            >
              <span>{locale === 'ar' ? 'استكشف المنتجات' : 'Explore Products'}</span>
              <ArrowRight className="w-4 h-4 text-[#D99B26] rtl:rotate-180" />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {items.map((product) => {
                const name = getLocalizedText(product.translations, locale, 'name');
                const categoryName = getLocalizedText(product.category?.translations, locale, 'name');
                const defaultVariant =
                  product.variants?.find((v) => v.isDefault) || product.variants?.[0] || null;
                const regularPrice = Number(defaultVariant?.price ?? product.regularPrice);
                const salePrice = defaultVariant?.salePrice
                  ? Number(defaultVariant.salePrice)
                  : product.salePrice
                    ? Number(product.salePrice)
                    : null;
                const hasDiscount = salePrice !== null && salePrice < regularPrice;
                const discountPct = hasDiscount
                  ? Math.round(((regularPrice - salePrice) / regularPrice) * 100)
                  : 0;
                const totalStock =
                  product.variants && product.variants.length > 0
                    ? product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
                    : 1;
                const inStock = totalStock > 0;
                const imageUrl =
                  product.images?.[0]?.url || '/uploads/products/aurelia-percale-sheet-set.webp';

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                    className="group bg-white rounded-3xl overflow-hidden border border-[#C8B79E]/35 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                  >
                    {/* Image */}
                    <div className="relative aspect-[4/3] bg-[#EEE6D9] overflow-hidden">
                      <Link to={`/product/${product.slug}`} className="block w-full h-full">
                        <img
                          src={imageUrl}
                          alt={name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </Link>

                      <div className="absolute top-3 start-3 flex flex-col gap-1.5">
                        {hasDiscount && (
                          <span className="px-2.5 py-1 rounded-full bg-[#0D1B4C] text-[#E8B857] text-[11px] font-bold shadow">
                            -{discountPct}%
                          </span>
                        )}
                        {!inStock && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold shadow">
                            {t.shop.outOfStock}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/90 hover:bg-rose-50 text-rose-600 flex items-center justify-center shadow-md transition-colors cursor-pointer"
                        aria-label="Remove from wishlist"
                        title={locale === 'ar' ? 'إزالة من المفضلة' : 'Remove from Wishlist'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Details */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        {categoryName && (
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#D99B26]">
                            {categoryName}
                          </p>
                        )}
                        <Link
                          to={`/product/${product.slug}`}
                          className="font-bold text-sm sm:text-base text-[#0D1B4C] hover:text-[#D99B26] transition-colors line-clamp-2 block"
                        >
                          {name}
                        </Link>
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-extrabold text-base text-[#0D1B4C]">
                              {(hasDiscount ? salePrice : regularPrice).toLocaleString()} {t.currency}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs text-neutral-400 line-through">
                                {regularPrice.toLocaleString()} {t.currency}
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-bold ${
                              inStock ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {inStock ? t.shop.inStock : t.shop.outOfStock}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-2 pt-2 border-t border-[#EEE6D9]">
                        <button
                          type="button"
                          disabled={!inStock}
                          onClick={() => addItem(product, defaultVariant, 1)}
                          className="col-span-4 py-2.5 px-3 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-300 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#D99B26]" />
                          <span>{inStock ? t.shop.addToCart : t.shop.outOfStock}</span>
                        </button>
                        <Link
                          to={`/product/${product.slug}`}
                          className="col-span-1 py-2.5 rounded-xl border border-[#C8B79E]/70 hover:border-[#0D1B4C] text-[#0D1B4C] flex items-center justify-center transition-colors"
                          aria-label="View Product"
                          title={locale === 'ar' ? 'عرض المنتج' : 'View Product'}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
