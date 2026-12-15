import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Category, Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';
import { ShopFilterSidebar } from '../components/shop/ShopFilterSidebar';
import { SubcategoryTabs } from '../components/shop/SubcategoryTabs';

export function ShopPage() {
  const { locale, t } = useLanguage();
  const isAr = locale === 'ar';
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const rawCategory = searchParams.get('category') || '';
  const rawSubcategory = searchParams.get('subcategory') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const maxPrice = searchParams.get('maxPrice') || '';
  const color = searchParams.get('color') || '';
  const size = searchParams.get('size') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const sale = searchParams.get('sale') === 'true';
  const page = Number(searchParams.get('page') || 1);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const categories = catData?.categories || [];

  // Resolve active main category and subcategory whether URL uses
  // ?category=<main>&subcategory=<sub> OR ?category=<sub>
  const { activeMainCategory, activeMainSlug, activeSubSlug } = useMemo(() => {
    if (!rawCategory) {
      return {
        activeMainCategory: null as Category | null,
        activeMainSlug: '',
        activeSubSlug: rawSubcategory,
      };
    }

    const directMain = categories.find((c) => c.slug === rawCategory);
    if (directMain) {
      return {
        activeMainCategory: directMain,
        activeMainSlug: directMain.slug,
        activeSubSlug: rawSubcategory,
      };
    }

    for (const parent of categories) {
      const child = (parent.children || []).find((sub) => sub.slug === rawCategory);
      if (child) {
        return {
          activeMainCategory: parent,
          activeMainSlug: parent.slug,
          activeSubSlug: child.slug,
        };
      }
    }

    return {
      activeMainCategory: null as Category | null,
      activeMainSlug: rawCategory,
      activeSubSlug: rawSubcategory,
    };
  }, [categories, rawCategory, rawSubcategory]);

  const updateFilter = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const selectMainCategory = (slug: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!slug) {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    next.delete('subcategory');
    next.set('page', '1');
    setSearchParams(next);
  };

  const selectSubcategory = (subSlug: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (activeMainSlug) {
      next.set('category', activeMainSlug);
    }
    if (!subSlug) {
      next.delete('subcategory');
    } else {
      next.set('subcategory', subSlug);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearAll = () => setSearchParams({});

  const queryString = new URLSearchParams({
    page: String(page),
    limit: '12',
    sort,
    ...(activeMainSlug ? { category: activeMainSlug } : {}),
    ...(activeSubSlug ? { subcategory: activeSubSlug } : {}),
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

  const products = data?.products || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };

  const headingTitle = activeMainCategory
    ? getLocalizedText(activeMainCategory.translations, locale, 'name')
    : t.shop.title;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Shop Page Heading */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">{headingTitle}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            {t.shop.showing} {products.length} / {pagination.total} {t.shop.results}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#C8B79E] text-sm font-semibold text-[#0D1B4C] shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.shop.filters}</span>
          </button>

          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            aria-label={isAr ? 'ترتيب حسب' : 'Sort by'}
            className="px-4 py-2 rounded-xl bg-white border border-[#C8B79E]/70 text-sm font-semibold text-[#0D1B4C] focus:outline-none focus:border-[#0D1B4C] shadow-sm"
          >
            <option value="newest">{t.shop.sortNewest}</option>
            <option value="popular">{t.shop.sortPopular}</option>
            <option value="price_asc">{t.shop.sortPriceAsc}</option>
            <option value="price_desc">{t.shop.sortPriceDesc}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Desktop Sidebar (Main Categories ONLY + Collapsible Filters) */}
        <aside className="hidden lg:block bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm h-fit sticky top-24">
          <ShopFilterSidebar
            categories={categories}
            activeMainSlug={activeMainSlug}
            maxPrice={maxPrice}
            color={color}
            size={size}
            inStock={inStock}
            sale={sale}
            onSelectMainCategory={selectMainCategory}
            onUpdateFilter={updateFilter}
            onClearAll={clearAll}
          />
        </aside>

        {/* Main Content: Horizontal Subcategory Tabs + Product Grid */}
        <div className="lg:col-span-3 space-y-6 min-w-0">
          {activeMainCategory && (
            <SubcategoryTabs
              mainCategory={activeMainCategory}
              activeSubSlug={activeSubSlug}
              onSelectSubcategory={selectSubcategory}
            />
          )}

          {isLoading ? (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl p-4 border border-[#C8B79E]/30 animate-pulse space-y-3"
                >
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
                className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-semibold hover:bg-[#162a6e] transition-colors"
              >
                {t.shop.clearAll}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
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
                      ? 'bg-[#0D1B4C] text-white shadow-sm'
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
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto z-10 shadow-2xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={isAr ? 'إغلاق الفلاتر' : 'Close filters'}
                className="p-2 rounded-lg hover:bg-[#EEE6D9] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ShopFilterSidebar
              categories={categories}
              activeMainSlug={activeMainSlug}
              maxPrice={maxPrice}
              color={color}
              size={size}
              inStock={inStock}
              sale={sale}
              onSelectMainCategory={selectMainCategory}
              onUpdateFilter={updateFilter}
              onClearAll={clearAll}
              onMobileClose={() => setMobileFiltersOpen(false)}
            />
          </div>
        </div>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
