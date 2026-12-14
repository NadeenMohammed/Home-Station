import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Category, Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';

export function ShopPage() {
  const { locale, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const maxPrice = searchParams.get('maxPrice') || '';
  const color = searchParams.get('color') || '';
  const size = searchParams.get('size') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const sale = searchParams.get('sale') === 'true';
  const page = Number(searchParams.get('page') || 1);

  const updateFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const clearAll = () => setSearchParams({});

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const queryString = new URLSearchParams({
    page: String(page),
    limit: '12',
    sort,
    ...(category ? { category } : {}),
    ...(search ? { search } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(color ? { color } : {}),
    ...(size ? { size } : {}),
    ...(inStock ? { inStock: 'true' } : {}),
    ...(sale ? { sale: 'true' } : {}),
  }).toString();

  const { data, isLoading } = useQuery({
    queryKey: ['shop-products', queryString],
    queryFn: () =>
      apiFetch<{
        products: Product[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/api/products?${queryString}`),
  });

  const categories = catData?.categories || [];
  const products = data?.products || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };

  const FilterPanel = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-base text-[#0D1B4C]">{t.shop.filters}</h3>
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-semibold text-[#D99B26] hover:underline"
        >
          {t.shop.clearAll}
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {t.shop.category}
        </p>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateFilter('category', null)}
            className={`w-full text-start px-3 py-1.5 rounded-lg text-sm transition-colors ${
              !category
                ? 'bg-[#0D1B4C] text-white font-semibold'
                : 'hover:bg-[#EEE6D9] text-[#282522]'
            }`}
          >
            {t.shop.allCategories}
          </button>
          {categories.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <button
                type="button"
                onClick={() => updateFilter('category', cat.slug)}
                className={`w-full text-start px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  category === cat.slug
                    ? 'bg-[#0D1B4C] text-white font-semibold'
                    : 'hover:bg-[#EEE6D9] text-[#282522]'
                }`}
              >
                {getLocalizedText(cat.translations, locale, 'name')}
              </button>
              {cat.children && cat.children.length > 0 && (
                <div className="ps-3 space-y-0.5">
                  {cat.children.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => updateFilter('category', sub.slug)}
                      className={`w-full text-start px-2.5 py-1 rounded-lg text-xs transition-colors ${
                        category === sub.slug
                          ? 'bg-[#D99B26]/20 text-[#0D1B4C] font-bold'
                          : 'text-neutral-600 hover:text-[#0D1B4C]'
                      }`}
                    >
                      • {getLocalizedText(sub.translations, locale, 'name')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Price Filter */}
      <div className="space-y-2 pt-3 border-t border-[#C8B79E]/30">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {t.shop.priceRange}
        </p>
        <input
          type="range"
          min={500}
          max={5000}
          step={250}
          value={maxPrice || 5000}
          onChange={(e) => updateFilter('maxPrice', e.target.value === '5000' ? null : e.target.value)}
          className="w-full accent-[#0D1B4C]"
        />
        <div className="flex justify-between text-xs font-medium text-neutral-600">
          <span>500 {t.currency}</span>
          <span>{maxPrice || '5,000+'} {t.currency}</span>
        </div>
      </div>

      {/* Color Filter */}
      <div className="space-y-2 pt-3 border-t border-[#C8B79E]/30">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {t.shop.color}
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Ivory', hex: '#F8F5EF' },
            { label: 'White', hex: '#FFFFFF' },
            { label: 'Beige', hex: '#C8B79E' },
            { label: 'Navy', hex: '#0D1B4C' },
            { label: 'Charcoal', hex: '#282522' },
          ].map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => updateFilter('color', color === c.label ? null : c.label)}
              title={c.label}
              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                color === c.label ? 'border-[#D99B26] scale-110' : 'border-[#C8B79E]'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </div>

      {/* Size Filter */}
      <div className="space-y-2 pt-3 border-t border-[#C8B79E]/30">
        <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          {t.shop.size}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {['King', 'Queen', 'Single', 'L / XL', '50x70'].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updateFilter('size', size === sz ? null : sz)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                size === sz
                  ? 'bg-[#0D1B4C] text-white border-[#0D1B4C]'
                  : 'bg-white border-[#C8B79E]/50 text-[#282522]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="space-y-2 pt-3 border-t border-[#C8B79E]/30">
        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : null)}
            className="rounded accent-[#0D1B4C] w-4 h-4"
          />
          <span>{t.shop.inStockOnly}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">{t.shop.title}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            {t.shop.showing} {products.length} / {pagination.total} {t.shop.results}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#C8B79E] text-sm font-semibold text-[#0D1B4C]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.shop.filters}</span>
          </button>

          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="px-4 py-2 rounded-xl bg-white border border-[#C8B79E]/70 text-sm font-semibold text-[#0D1B4C] focus:outline-none"
          >
            <option value="newest">{t.shop.sortNewest}</option>
            <option value="popular">{t.shop.sortPopular}</option>
            <option value="price_asc">{t.shop.sortPriceAsc}</option>
            <option value="price_desc">{t.shop.sortPriceDesc}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block bg-white rounded-2xl p-6 border border-[#C8B79E]/30 shadow-sm h-fit sticky top-24">
          <FilterPanel />
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3 space-y-8">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-4 border border-[#C8B79E]/30 animate-pulse space-y-3">
                  <div className="aspect-square bg-[#EEE6D9] rounded-xl" />
                  <div className="h-4 bg-[#EEE6D9] rounded w-3/4" />
                  <div className="h-4 bg-[#EEE6D9] rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-[#C8B79E]/30 space-y-4">
              <p className="text-neutral-600 font-medium">{t.shop.noProducts}</p>
              <button
                type="button"
                onClick={clearAll}
                className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-semibold"
              >
                {t.shop.clearAll}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateFilter('page', String(p))}
                  className={`w-10 h-10 rounded-xl font-bold text-sm transition-colors ${
                    p === pagination.page
                      ? 'bg-[#0D1B4C] text-white'
                      : 'bg-white border border-[#C8B79E]/50 text-[#282522] hover:bg-[#EEE6D9]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto z-10">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-lg hover:bg-[#EEE6D9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
