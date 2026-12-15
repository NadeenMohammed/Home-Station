import { useState } from 'react';
import { ChevronDown, LayoutGrid, RotateCcw, Sparkles } from 'lucide-react';
import type { Category } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';

interface ShopFilterSidebarProps {
  categories: Category[];
  activeMainSlug: string;
  maxPrice: string;
  color: string;
  size: string;
  inStock: boolean;
  sale: boolean;
  onSelectMainCategory: (slug: string | null) => void;
  onUpdateFilter: (key: string, value: string | null) => void;
  onClearAll: () => void;
  onMobileClose?: () => void;
}

interface FilterAccordionProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

function FilterAccordion({ title, defaultOpen = true, children }: FilterAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-[#C8B79E]/30 pt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-start group py-0.5"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-[#0D1B4C]/80 group-hover:text-[#0D1B4C] transition-colors">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#C8B79E] group-hover:text-[#0D1B4C] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        className={`grid transition-all duration-200 ease-out ${
          open ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

export function ShopFilterSidebar({
  categories,
  activeMainSlug,
  maxPrice,
  color,
  size,
  inStock,
  sale,
  onSelectMainCategory,
  onUpdateFilter,
  onClearAll,
  onMobileClose,
}: ShopFilterSidebarProps) {
  const { locale, t } = useLanguage();
  const isAr = locale === 'ar';

  const activeCount = [activeMainSlug, maxPrice, color, size, inStock ? '1' : '', sale ? '1' : ''].filter(
    Boolean
  ).length;

  const handleCatClick = (slug: string | null) => {
    onSelectMainCategory(slug);
    onMobileClose?.();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-base text-[#0D1B4C]">{t.shop.filters}</h3>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D99B26]/15 text-[#0D1B4C] border border-[#D99B26]/30">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onClearAll();
              onMobileClose?.();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D99B26] hover:text-[#b87f14] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t.shop.clearAll}</span>
          </button>
        )}
      </div>

      {/* Main Categories ONLY (no nested subcategories) */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0D1B4C]/80">
          {t.shop.category}
        </p>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handleCatClick(null)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 ${
              !activeMainSlug
                ? 'bg-[#0D1B4C] text-white font-semibold shadow-sm'
                : 'bg-[#F8F5EF]/60 hover:bg-[#EEE6D9] text-[#282522] font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutGrid
                className={`w-4 h-4 ${!activeMainSlug ? 'text-[#D99B26]' : 'text-[#0D1B4C]/60'}`}
              />
              <span>{t.shop.allCategories}</span>
            </span>
          </button>

          {categories.map((cat) => {
            const isSelected = activeMainSlug === cat.slug;
            const catCount = cat._count?.products;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCatClick(cat.slug)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 group ${
                  isSelected
                    ? 'bg-[#0D1B4C] text-white font-semibold shadow-sm'
                    : 'hover:bg-[#F8F5EF] text-[#282522] font-medium border border-transparent hover:border-[#C8B79E]/30'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#D99B26]'
                        : 'bg-[#C8B79E] group-hover:bg-[#0D1B4C]/50'
                    }`}
                  />
                  <span className="truncate">{getLocalizedText(cat.translations, locale, 'name')}</span>
                </span>
                {typeof catCount === 'number' && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-[#EEE6D9]/80 text-neutral-600'
                    }`}
                  >
                    {catCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <FilterAccordion title={t.shop.priceRange} defaultOpen>
        <div className="space-y-2.5 px-0.5">
          <input
            type="range"
            min={500}
            max={10000}
            step={250}
            value={maxPrice || 10000}
            onChange={(e) =>
              onUpdateFilter('maxPrice', e.target.value === '10000' ? null : e.target.value)
            }
            className="w-full accent-[#0D1B4C] cursor-pointer"
          />
          <div className="flex items-center justify-between text-xs font-semibold text-[#0D1B4C]">
            <span className="px-2 py-1 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]/30">
              500 {t.currency}
            </span>
            <span className="px-2 py-1 rounded-lg bg-[#F8F5EF] border border-[#C8B79E]/30">
              {maxPrice ? `${Number(maxPrice).toLocaleString()} ${t.currency}` : `10,000+ ${t.currency}`}
            </span>
          </div>
        </div>
      </FilterAccordion>

      {/* Availability & Offers */}
      <FilterAccordion title={isAr ? 'التوفر والعروض' : 'Availability'} defaultOpen>
        <div className="space-y-2.5">
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#282522] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => onUpdateFilter('inStock', e.target.checked ? 'true' : null)}
              className="rounded accent-[#0D1B4C] w-4 h-4 cursor-pointer"
            />
            <span>{t.shop.inStockOnly}</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#282522] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sale}
              onChange={(e) => onUpdateFilter('sale', e.target.checked ? 'true' : null)}
              className="rounded accent-[#D99B26] w-4 h-4 cursor-pointer"
            />
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>{isAr ? 'العروض والتخفيضات' : 'Special Offers'}</span>
            </span>
          </label>
        </div>
      </FilterAccordion>

      {/* Color */}
      <FilterAccordion title={t.shop.color} defaultOpen={Boolean(color)}>
        <div className="flex flex-wrap gap-2.5 pt-0.5">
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
              onClick={() => onUpdateFilter('color', color === c.label ? null : c.label)}
              title={c.label}
              aria-label={c.label}
              className={`w-7 h-7 rounded-full border-2 transition-all ${
                color === c.label
                  ? 'border-[#D99B26] ring-2 ring-[#D99B26]/30 scale-110'
                  : 'border-[#C8B79E] hover:scale-105'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </FilterAccordion>

      {/* Size */}
      <FilterAccordion title={t.shop.size} defaultOpen={Boolean(size)}>
        <div className="flex flex-wrap gap-1.5">
          {['King', 'Queen', 'Single', 'L / XL', '50x70'].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => onUpdateFilter('size', size === sz ? null : sz)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                size === sz
                  ? 'bg-[#0D1B4C] text-white border-[#0D1B4C]'
                  : 'bg-[#F8F5EF]/60 border-[#C8B79E]/50 text-[#282522] hover:bg-[#EEE6D9]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </FilterAccordion>
    </div>
  );
}
