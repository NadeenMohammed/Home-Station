import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useWishlist } from '../contexts/WishlistContext';
import { useLanguage } from '../contexts/LanguageContext';
import { ProductCard } from '../components/common/ProductCard';

export function WishlistPage() {
  const { items } = useWishlist();
  const { locale, t } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">{t.nav.wishlist}</h1>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#C8B79E]/35 space-y-4">
          <Heart className="w-12 h-12 text-[#C8B79E] mx-auto" />
          <p className="text-neutral-600">
            {locale === 'ar' ? 'قائمة المفضلة فارغة حالياً.' : 'Your wishlist is empty.'}
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
