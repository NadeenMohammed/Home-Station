import type { Category } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';

interface SubcategoryTabsProps {
  mainCategory: Category;
  activeSubSlug: string;
  onSelectSubcategory: (subSlug: string | null) => void;
}

/**
 * Horizontal subcategory navigation tabs displayed directly above the
 * Shop product grid whenever a main category with subcategories is active.
 */
export function SubcategoryTabs({
  mainCategory,
  activeSubSlug,
  onSelectSubcategory,
}: SubcategoryTabsProps) {
  const { locale } = useLanguage();
  const isAr = locale === 'ar';
  const subcategories = mainCategory.children || [];

  if (subcategories.length === 0) return null;

  return (
    <div
      className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#C8B79E]/35 p-2 shadow-sm"
      role="tablist"
      aria-label={getLocalizedText(mainCategory.translations, locale, 'name')}
    >
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 px-0.5">
        <button
          type="button"
          role="tab"
          aria-selected={!activeSubSlug}
          onClick={() => onSelectSubcategory(null)}
          className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
            !activeSubSlug
              ? 'bg-[#0D1B4C] text-white shadow-sm ring-1 ring-[#D99B26]/40'
              : 'bg-[#F8F5EF]/80 text-[#282522] hover:bg-[#EEE6D9] hover:text-[#0D1B4C]'
          }`}
        >
          <span>{isAr ? 'الكل' : 'All'}</span>
          {typeof mainCategory._count?.products === 'number' && (
            <span
              className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                !activeSubSlug ? 'bg-white/15 text-white' : 'bg-white text-neutral-600'
              }`}
            >
              {mainCategory._count.products}
            </span>
          )}
        </button>

        {subcategories.map((sub) => {
          const isActive = activeSubSlug === sub.slug;
          const subCount = sub._count?.subProducts;
          return (
            <button
              key={sub.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectSubcategory(sub.slug)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                isActive
                  ? 'bg-[#0D1B4C] text-white shadow-sm ring-1 ring-[#D99B26]/40'
                  : 'bg-[#F8F5EF]/80 text-[#282522] hover:bg-[#EEE6D9] hover:text-[#0D1B4C]'
              }`}
            >
              <span>{getLocalizedText(sub.translations, locale, 'name')}</span>
              {typeof subCount === 'number' && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    isActive ? 'bg-white/15 text-white' : 'bg-white text-neutral-600'
                  }`}
                >
                  {subCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
