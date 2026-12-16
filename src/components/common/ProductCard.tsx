import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { locale, t } = useLanguage();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const hasMultipleVariants = (product.variants?.length || 0) > 1;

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

  const discountPct =
    salePrice && regularPrice > salePrice
      ? Math.round(((regularPrice - salePrice) / regularPrice) * 100)
      : 0;

  const totalStock = product.variants?.length
    ? product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
    : 0;
  const outOfStock = totalStock <= 0;

  const featuredImgObj =
    product.images?.find((i) => i.isFeatured) || product.images?.[0];
  const imageUrl = featuredImgObj?.url || '/uploads/products/aurelia-percale-sheet-set.webp';

  // Hover image is the first non-featured gallery image if available
  const hoverImageUrl =
    product.images?.find((i) => !i.isFeatured && i.url !== imageUrl)?.url ||
    product.images?.find((i) => i.url !== imageUrl)?.url ||
    null;

  const wishlisted = isWishlisted(product.id);
  const hasReviews = Number(product.reviewCount || 0) > 0;

  const handleAddToCart = async () => {
    if (outOfStock || adding) return;
    if (hasMultipleVariants) {
      if (onQuickView) {
        onQuickView(product);
      } else {
        navigate(`/product/${product.slug}`);
      }
      return;
    }
    setAdding(true);
    try {
      await addItem(product, defaultVariant, 1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.3 }}
      className="group relative bg-white rounded-2xl border border-[#C8B79E]/35 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
    >
      {/* Image Container */}
      <div className="relative aspect-[4/4.2] bg-[#F8F5EF] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full relative">
          <img
            src={imageUrl}
            alt={name}
            loading="lazy"
            className={`w-full h-full object-cover transition-all duration-500 ${
              hoverImageUrl ? 'group-hover:opacity-0' : 'group-hover:scale-105'
            } ${outOfStock ? 'opacity-75' : ''}`}
          />
          {hoverImageUrl && (
            <img
              src={hoverImageUrl}
              alt={`${name} gallery preview`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
            />
          )}
        </Link>

        {/* Dynamic Badges */}
        <div className="absolute top-3 start-3 flex flex-col gap-1.5 z-10 pointer-events-none">
          {discountPct > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#0D1B4C] text-[#E8B857] shadow-sm">
              -{discountPct}%
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D99B26] text-[#0D1B4C] shadow-sm uppercase tracking-wider">
              {locale === 'ar' ? 'جديد' : 'New'}
            </span>
          )}
          {product.isFeatured && !product.isNewArrival && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-[#0D1B4C] border border-[#C8B79E]/50 shadow-xs uppercase tracking-wider">
              {locale === 'ar' ? 'مميز' : 'Featured'}
            </span>
          )}
          {outOfStock && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow-sm">
              {t.shop.outOfStock}
            </span>
          )}
        </div>

        {/* Floating Actions (Wishlist + Quick View) */}
        <div className="absolute top-3 end-3 flex flex-col gap-2 z-10">
          <motion.button
            whileTap={{ scale: 0.88 }}
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-md backdrop-blur-md transition-colors cursor-pointer ${
              wishlisted
                ? 'bg-[#0D1B4C] text-[#D99B26]'
                : 'bg-white/90 text-[#282522] hover:bg-[#0D1B4C] hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </motion.button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={t.shop.quickView}
              className="w-9 h-9 rounded-full bg-white/90 text-[#282522] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow-md backdrop-blur-md transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Desktop Quick Add Bar */}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-250 z-10 hidden sm:block">
          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0D1B4C]/95 hover:bg-[#0D1B4C] disabled:bg-neutral-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg backdrop-blur-md cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            {adding ? (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <ShoppingBag className="w-3.5 h-3.5 text-[#D99B26]" />
            )}
            <span>
              {outOfStock
                ? t.shop.outOfStock
                : hasMultipleVariants
                  ? locale === 'ar'
                    ? 'اختر المواصفات'
                    : 'Select Options'
                  : t.shop.addToCart}
            </span>
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#282522]/60 truncate">
              {categoryName}
            </span>
            {hasReviews && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#282522] shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                {Number(product.ratingAvg).toFixed(1)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="font-bold text-sm sm:text-base text-[#0D1B4C] hover:text-[#D99B26] transition-colors line-clamp-2 leading-snug block"
          >
            {name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-base font-extrabold text-[#0D1B4C]">
              {(salePrice ?? regularPrice).toLocaleString()} {t.currency}
            </span>
            {salePrice && regularPrice > salePrice && (
              <span className="text-[11px] sm:text-xs text-neutral-400 line-through">
                {regularPrice.toLocaleString()} {t.currency}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
            className="sm:hidden w-9 h-9 rounded-xl bg-[#0D1B4C] disabled:bg-neutral-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={t.shop.addToCart}
          >
            {adding ? (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
