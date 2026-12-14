import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Category } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';

export function CategoriesPage() {
  const { locale, t } = useLanguage();

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const categories = data?.categories || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0D1B4C]">
          {t.home.shopByCategory}
        </h1>
        <p className="text-sm text-[#282522]/75">{t.home.shopByCategorySub}</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-3xl bg-white animate-pulse border border-[#C8B79E]/30" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {categories.map((cat) => {
            const name = getLocalizedText(cat.translations, locale, 'name');
            const desc = getLocalizedText(cat.translations, locale, 'description');
            const count = cat._count?.products ?? 0;

            return (
              <div
                key={cat.id}
                className="bg-white rounded-3xl border border-[#C8B79E]/35 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col"
              >
                <Link
                  to={`/shop?category=${cat.slug}`}
                  className="group relative aspect-[16/10] bg-[#0D1B4C] overflow-hidden block"
                >
                  <img
                    src={cat.imageUrl || '/images/products/bedsheet-set.jpg'}
                    alt={name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B4C]/90 via-[#0D1B4C]/25 to-transparent" />
                  <div className="absolute bottom-4 inset-x-5 flex items-end justify-between text-white">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#E8B857]">
                        {count} {locale === 'ar' ? 'منتجات' : 'items'}
                      </span>
                      <h2 className="text-xl font-extrabold">{name}</h2>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-[#D99B26] text-[#0D1B4C] flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </span>
                  </div>
                </Link>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  {desc && <p className="text-xs text-[#282522]/75 leading-relaxed">{desc}</p>}

                  {cat.children && cat.children.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {cat.children.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/shop?category=${sub.slug}`}
                          className="px-3 py-1 rounded-full bg-[#F8F5EF] hover:bg-[#0D1B4C] hover:text-white text-xs font-semibold text-[#0D1B4C] border border-[#C8B79E]/40 transition-colors"
                        >
                          {getLocalizedText(sub.translations, locale, 'name')}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
