import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Heart,
  LayoutDashboard,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCart } from '../../contexts/CartContext';
import { useWishlist } from '../../contexts/WishlistContext';
import { useAuth } from '../../contexts/AuthContext';
import { getLocalizedText } from '../../i18n/translations';
import { apiFetch } from '../../services/api';
import type { Category, Product } from '../../types';
import { BrandLogo } from '../common/BrandLogo';

interface StoreHeaderProps {
  categories: Category[];
  settings?: Record<string, string>;
}

export function StoreHeader({ categories, settings }: StoreHeaderProps) {
  const { locale, toggleLocale, t } = useLanguage();
  const isAr = locale === 'ar';
  const { itemCount, openDrawer } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [hotelsMenuOpen, setHotelsMenuOpen] = useState(false);
  const [mobileHotelsOpen, setMobileHotelsOpen] = useState(false);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const megaCloseTimerRef = useRef<number | null>(null);

  const cancelMegaMenuClose = () => {
    if (megaCloseTimerRef.current !== null) {
      window.clearTimeout(megaCloseTimerRef.current);
      megaCloseTimerRef.current = null;
    }
  };

  const openMegaMenu = (categoryId?: number) => {
    cancelMegaMenuClose();
    setSearchOpen(false);
    setHotelsMenuOpen(false);
    if (categoryId !== undefined) setHoveredCategoryId(categoryId);
    setMegaMenuOpen(true);
  };

  const scheduleCloseMegaMenu = () => {
    cancelMegaMenuClose();
    megaCloseTimerRef.current = window.setTimeout(() => {
      setMegaMenuOpen(false);
    }, 130);
  };

  const closeMegaMenuNow = () => {
    cancelMegaMenuClose();
    setMegaMenuOpen(false);
  };

  const activeCategories = categories.filter((c) => c.isActive);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelMegaMenuClose();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 240);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaMenuOpen(false);
        setHotelsMenuOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaMenuOpen(false);
        setHotelsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  useEffect(() => {
    setMegaMenuOpen(false);
    setHotelsMenuOpen(false);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const { data: searchData, isFetching: searchingProducts } = useQuery({
    queryKey: ['header-search', debouncedSearch],
    queryFn: () =>
      apiFetch<{ products: Product[] }>(
        `/api/products?search=${encodeURIComponent(debouncedSearch)}&limit=5`
      ),
    enabled: searchOpen && debouncedSearch.length >= 2,
  });

  const searchResults = searchData?.products || [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const announcementText = isAr
    ? settings?.announcement_ar?.trim() ||
      'اكتشف أساسيات غرفة النوم المصممة لتجعل منزلك أكثر دفئاً وأناقة. تسوق المجموعة.'
    : settings?.announcement_en?.trim() ||
      'Discover bedroom essentials crafted to bring quiet comfort and warmth into your home.';

  const featuredCategory =
    activeCategories.find((c) => c.id === hoveredCategoryId) || activeCategories[0];

  const isPathActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-[#101D46] text-[#F8F6F1] text-[11px] sm:text-xs py-2 px-4 text-center tracking-[0.06em] border-b border-[#D9A12E]/25">
        <span className="inline-flex items-center justify-center gap-2.5 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D9A12E] shrink-0" />
          <span>{announcementText}</span>
        </span>
      </div>

      {/* Multi-Layer Luxury Sticky Header */}
      <header
        ref={headerRef}
        onMouseLeave={scheduleCloseMegaMenu}
        className={`sticky top-0 z-40 transition-all duration-300 border-b ${
          scrolled
            ? 'bg-[#FFFFFF]/95 backdrop-blur-md border-[#E9E1D4] shadow-[0_8px_30px_rgba(16,29,70,0.06)]'
            : 'bg-[#FFFFFF] border-[#E9E1D4]/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Layer 1: Balanced 3-Section Main Header */}
          <div
            onMouseEnter={closeMegaMenuNow}
            className={`grid grid-cols-3 items-center transition-all duration-300 ${
              scrolled ? 'h-16 sm:h-[68px]' : 'h-[72px] sm:h-20'
            }`}
          >
            {/* Left Section: Desktop Search + Language | Mobile Menu + Search */}
            <div className="flex items-center gap-1.5 sm:gap-3 justify-start">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="lg:hidden p-2 -ms-2 rounded-lg text-[#101D46] hover:bg-[#F8F6F1] transition-colors cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMegaMenuNow();
                  setSearchOpen((s) => !s);
                }}
                className="inline-flex items-center gap-2 px-2 sm:px-2.5 py-2 rounded-lg text-[#101D46] hover:text-[#D9A12E] hover:bg-[#F8F6F1] transition-colors cursor-pointer"
                aria-label={isAr ? 'بحث' : 'Search'}
                aria-expanded={searchOpen}
              >
                <Search className="w-[18px] h-[18px] stroke-[1.75]" />
                <span className="hidden lg:inline text-[11px] font-semibold uppercase tracking-[0.14em]">
                  {isAr ? 'بحث' : 'Search'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleLocale}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E9E1D4] hover:border-[#101D46] text-[11px] font-semibold tracking-wider text-[#101D46] bg-[#F8F6F1]/60 transition-colors cursor-pointer whitespace-nowrap"
                aria-label="Switch language"
              >
                <Globe className="w-3.5 h-3.5 text-[#D9A12E]" />
                <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
              </button>
            </div>

            {/* Center Section: Official Centered Home Station Logo */}
            <div className="flex items-center justify-center">
              <BrandLogo
                variant="light"
                size={scrolled ? 'sm' : 'md'}
                className="justify-center"
              />
            </div>

            {/* Right Section: Admin + Account + Wishlist + Cart */}
            <div className="flex items-center gap-1 sm:gap-2.5 justify-end">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101D46] text-[#F8F6F1] text-[11px] font-semibold tracking-wider uppercase hover:bg-[#0b1536] transition-colors whitespace-nowrap"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#D9A12E]" />
                  <span>{isAr ? 'الإدارة' : 'Admin'}</span>
                </Link>
              )}

              <Link
                to="/account"
                className="hidden sm:inline-flex items-center gap-1.5 p-2 rounded-lg text-[#101D46] hover:text-[#D9A12E] hover:bg-[#F8F6F1] transition-colors"
                aria-label={t.nav.account}
                title={user?.name || t.nav.account}
              >
                <User className="w-[18px] h-[18px] stroke-[1.75]" />
              </Link>

              <Link
                to="/wishlist"
                className="relative inline-flex items-center p-2 rounded-lg text-[#101D46] hover:text-[#D9A12E] hover:bg-[#F8F6F1] transition-colors"
                aria-label={t.nav.wishlist}
              >
                <Heart className="w-[18px] h-[18px] stroke-[1.75]" />
                {wishlistItems.length > 0 && (
                  <span className="absolute top-0.5 end-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D9A12E] text-[#101D46] text-[10px] font-bold flex items-center justify-center leading-none">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={openDrawer}
                className="relative inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-lg bg-[#101D46] text-[#F8F6F1] hover:bg-[#192b63] transition-colors cursor-pointer"
                aria-label={t.nav.cart}
              >
                <ShoppingBag className="w-[17px] h-[17px] text-[#D9A12E] stroke-[1.8]" />
                <span className="text-xs font-bold tabular-nums">{itemCount}</span>
              </button>
            </div>
          </div>

          {/* Layer 2: Editorial Desktop Navigation Row */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center gap-7 xl:gap-9 border-t border-[#E9E1D4]/75 h-11 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#292929]"
          >
            <Link
              to="/"
              onMouseEnter={closeMegaMenuNow}
              className={`relative py-3 transition-colors hover:text-[#101D46] ${
                isPathActive('/') ? 'text-[#101D46]' : ''
              }`}
            >
              <span>{t.nav.home}</span>
              {isPathActive('/') && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
              )}
            </Link>

            <div
              className="relative flex items-center"
              onMouseEnter={() => openMegaMenu()}
              onMouseLeave={scheduleCloseMegaMenu}
            >
              <Link
                to="/shop"
                onClick={closeMegaMenuNow}
                className={`relative inline-flex items-center gap-1 py-3 transition-colors hover:text-[#101D46] ${
                  isPathActive('/shop') ? 'text-[#101D46]' : ''
                }`}
              >
                <span>{t.nav.shop}</span>
                {isPathActive('/shop') && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
                )}
              </Link>
              <button
                type="button"
                onClick={() => (megaMenuOpen ? closeMegaMenuNow() : openMegaMenu())}
                className="p-1 text-[#101D46] hover:text-[#D9A12E] transition-colors cursor-pointer"
                aria-label="Toggle categories mega menu"
                aria-expanded={megaMenuOpen}
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    megaMenuOpen ? 'rotate-180 text-[#D9A12E]' : ''
                  }`}
                />
              </button>
            </div>

            {activeCategories.slice(0, 4).map((cat) => {
              const isCatActive =
                location.pathname === '/shop' &&
                new URLSearchParams(location.search).get('category') === cat.slug;
              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  onMouseEnter={() => openMegaMenu(cat.id)}
                  onMouseLeave={scheduleCloseMegaMenu}
                  onClick={closeMegaMenuNow}
                  className={`relative py-3 transition-colors hover:text-[#101D46] whitespace-nowrap ${
                    isCatActive ? 'text-[#101D46]' : ''
                  }`}
                >
                  <span>{getLocalizedText(cat.translations, locale, 'name')}</span>
                  {isCatActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
                  )}
                </Link>
              );
            })}

            {/* Hotels Dropdown */}
            <div
              className="relative flex items-center"
              onMouseEnter={() => {
                closeMegaMenuNow();
                setHotelsMenuOpen(true);
              }}
              onMouseLeave={() => setHotelsMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  closeMegaMenuNow();
                  setHotelsMenuOpen((o) => !o);
                }}
                aria-expanded={hotelsMenuOpen}
                aria-haspopup="menu"
                className={`relative inline-flex items-center gap-1 py-3 transition-colors hover:text-[#101D46] whitespace-nowrap cursor-pointer ${
                  isPathActive('/hotel-partners') || isPathActive('/hotel-solutions')
                    ? 'text-[#101D46]'
                    : ''
                }`}
              >
                <span>{isAr ? 'الفنادق' : 'Hotels'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    hotelsMenuOpen ? 'rotate-180 text-[#D9A12E]' : ''
                  }`}
                />
                {(isPathActive('/hotel-partners') || isPathActive('/hotel-solutions')) && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
                )}
              </button>

              <AnimatePresence>
                {hotelsMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    role="menu"
                    className="absolute top-full start-0 w-72 bg-white border border-[#E9E1D4] rounded-b-xl shadow-[0_18px_40px_rgba(16,29,70,0.1)] py-2 z-50 normal-case tracking-normal"
                  >
                    <Link
                      to="/hotel-partners"
                      role="menuitem"
                      onClick={() => setHotelsMenuOpen(false)}
                      className={`block px-4 py-3 hover:bg-[#F8F6F1] transition-colors ${
                        isPathActive('/hotel-partners') ? 'bg-[#F8F6F1]' : ''
                      }`}
                    >
                      <p className="text-xs font-bold text-[#101D46]">
                        {isAr ? 'شركاؤنا من الفنادق' : 'Our Hotel Partners'}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        {isAr
                          ? 'تعرّف على الفنادق والمنتجعات الشريكة'
                          : 'Trusted hotels & hospitality partners'}
                      </p>
                    </Link>
                    <Link
                      to="/hotel-solutions"
                      role="menuitem"
                      onClick={() => setHotelsMenuOpen(false)}
                      className={`block px-4 py-3 hover:bg-[#F8F6F1] transition-colors border-t border-[#E9E1D4]/60 ${
                        isPathActive('/hotel-solutions') ? 'bg-[#F8F6F1]' : ''
                      }`}
                    >
                      <p className="text-xs font-bold text-[#101D46]">
                        {isAr ? 'مفروشات الفنادق والتصنيع المخصص' : 'Hotel Linen & Custom Manufacturing'}
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        {isAr
                          ? 'بوابة التوريد وطلبات عروض الأسعار للفنادق'
                          : 'B2B textile catalog & custom quote requests'}
                      </p>
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/about"
              onMouseEnter={closeMegaMenuNow}
              className={`relative py-3 transition-colors hover:text-[#101D46] whitespace-nowrap ${
                isPathActive('/about') ? 'text-[#101D46]' : ''
              }`}
            >
              <span>{t.nav.about}</span>
              {isPathActive('/about') && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
              )}
            </Link>

            <Link
              to="/contact"
              onMouseEnter={closeMegaMenuNow}
              className={`relative py-3 transition-colors hover:text-[#101D46] whitespace-nowrap ${
                isPathActive('/contact') ? 'text-[#101D46]' : ''
              }`}
            >
              <span>{t.nav.contact}</span>
              {isPathActive('/contact') && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D9A12E]" />
              )}
            </Link>
          </nav>
        </div>

        {/* Luxury Editorial Mega Menu */}
        <AnimatePresence>
          {megaMenuOpen && activeCategories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onMouseEnter={cancelMegaMenuClose}
              onMouseLeave={scheduleCloseMegaMenu}
              className="hidden lg:block absolute inset-x-0 top-full bg-[#FFFFFF] border-b border-[#E9E1D4] shadow-[0_24px_60px_rgba(16,29,70,0.09)] z-50 max-h-[calc(100vh-120px)] overflow-y-auto"
            >
              <div className="max-w-7xl mx-auto px-8 py-8">
                <div className="grid grid-cols-12 gap-8 items-start">
                  {/* Categories & Subcategories Columns */}
                  <div className="col-span-8 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#E9E1D4] pb-3">
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#101D46]">
                        {t.home.shopByCategory}
                      </span>
                      <div className="flex items-center gap-6 text-xs font-semibold">
                        <Link
                          to="/shop"
                          onClick={() => setMegaMenuOpen(false)}
                          className="text-[#101D46] hover:text-[#D9A12E] transition-colors inline-flex items-center gap-1"
                        >
                          <span>{isAr ? 'جميع المنتجات' : 'All Products'}</span>
                          <ArrowRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
                        </Link>
                        <Link
                          to="/categories"
                          onClick={() => setMegaMenuOpen(false)}
                          className="text-[#D9A12E] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{isAr ? 'جميع الأقسام' : 'All Categories'}</span>
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-x-6 gap-y-6">
                      {activeCategories.map((cat) => {
                        const activeSubs = (cat.children || []).filter((s) => s.isActive);
                        const isHighlighted = featuredCategory?.id === cat.id;
                        return (
                          <div
                            key={cat.id}
                            onMouseEnter={() => setHoveredCategoryId(cat.id)}
                            className={`space-y-2 rounded-xl p-2.5 -m-2.5 transition-colors ${
                              isHighlighted ? 'bg-[#F8F6F1]' : ''
                            }`}
                          >
                            <Link
                              to={`/shop?category=${cat.slug}`}
                              onClick={closeMegaMenuNow}
                              className={`block font-serif text-base font-semibold transition-colors ${
                                isHighlighted
                                  ? 'text-[#D9A12E]'
                                  : 'text-[#101D46] hover:text-[#D9A12E]'
                              }`}
                            >
                              {getLocalizedText(cat.translations, locale, 'name')}
                            </Link>
                            {activeSubs.length > 0 && (
                              <ul className="space-y-1.5 border-s border-[#E9E1D4] ps-3">
                                {activeSubs.map((sub) => (
                                  <li key={sub.id}>
                                    <Link
                                      to={`/shop?category=${sub.slug}`}
                                      onClick={() => setMegaMenuOpen(false)}
                                      className="text-xs text-[#292929]/75 hover:text-[#101D46] transition-colors block"
                                    >
                                      {getLocalizedText(sub.translations, locale, 'name')}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Editorial Featured Category Spotlight */}
                  {featuredCategory && (
                    <div className="col-span-4 border-s border-[#E9E1D4] ps-8">
                      <Link
                        to={`/shop?category=${featuredCategory.slug}`}
                        onClick={() => setMegaMenuOpen(false)}
                        className="group block space-y-3"
                      >
                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F8F6F1] border border-[#E9E1D4]">
                          <img
                            src={
                              featuredCategory.imageUrl ||
                              '/uploads/products/aurelia-percale-sheet-set.webp'
                            }
                            alt={getLocalizedText(featuredCategory.translations, locale, 'name')}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D9A12E]">
                              {isAr ? 'مجموعة مميزة' : 'Featured Collection'}
                            </p>
                            <p className="font-serif text-lg font-semibold text-[#101D46] group-hover:text-[#D9A12E] transition-colors">
                              {getLocalizedText(featuredCategory.translations, locale, 'name')}
                            </p>
                          </div>
                          <ArrowRight
                            className={`w-4 h-4 text-[#101D46] group-hover:text-[#D9A12E] transition-colors ${
                              isAr ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Refined Expandable Search Panel */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[#E9E1D4] bg-[#F8F6F1]"
            >
              <div className="max-w-3xl mx-auto px-4 py-4 space-y-3">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#101D46]/50 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.nav.searchPlaceholder}
                      autoFocus
                      className="w-full ps-10 pe-10 py-2.5 rounded-lg border border-[#E9E1D4] bg-[#FFFFFF] text-sm text-[#292929] focus:outline-none focus:border-[#101D46]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute top-1/2 -translate-y-1/2 end-3 text-neutral-400 hover:text-[#101D46] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#101D46] text-[#F8F6F1] text-xs font-bold uppercase tracking-wider hover:bg-[#192b63] transition-colors cursor-pointer"
                  >
                    {isAr ? 'بحث' : 'Search'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="p-2.5 rounded-lg border border-[#E9E1D4] bg-white text-[#101D46] hover:bg-[#E9E1D4]/40 cursor-pointer"
                    aria-label="Close search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>

                {/* Live Product Suggestions */}
                {debouncedSearch.length >= 2 && (
                  <div className="bg-white rounded-xl border border-[#E9E1D4] divide-y divide-[#E9E1D4]/60 overflow-hidden">
                    {searchingProducts ? (
                      <div className="px-4 py-3 text-xs text-neutral-500">
                        {isAr ? 'جاري البحث...' : 'Searching collection...'}
                      </div>
                    ) : searchResults.length > 0 ? (
                      <>
                        {searchResults.map((p) => {
                          const name = getLocalizedText(p.translations, locale, 'name');
                          const img = p.images?.find((i) => i.isFeatured)?.url || p.images?.[0]?.url;
                          return (
                            <Link
                              key={p.id}
                              to={`/product/${p.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8F6F1] transition-colors"
                            >
                              {img && (
                                <img
                                  src={img}
                                  alt={name}
                                  className="w-10 h-10 rounded-lg object-cover border border-[#E9E1D4] shrink-0"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-[#101D46] truncate">{name}</p>
                                <p className="text-xs text-[#D9A12E] font-bold">
                                  {Number(p.salePrice || p.regularPrice).toLocaleString()} {t.currency}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#101D46] hover:bg-[#F8F6F1] cursor-pointer"
                        >
                          {isAr
                            ? `عرض جميع النتائج لـ "${debouncedSearch}"`
                            : `View all results for "${debouncedSearch}"`}
                        </button>
                      </>
                    ) : (
                      <div className="px-4 py-3 text-xs text-neutral-500">
                        {isAr ? 'لم يتم العثور على منتجات مطابقة.' : 'No matching products found.'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Dedicated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-[#101D46]/45 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: isAr ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '100%' : '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="relative w-80 max-w-[88vw] bg-[#F8F6F1] h-full shadow-2xl flex flex-col z-10 border-e border-[#E9E1D4]"
              aria-label="Mobile Navigation"
            >
              {/* Drawer Top */}
              <div className="px-5 py-4 bg-white border-b border-[#E9E1D4] flex items-center justify-between shrink-0">
                <BrandLogo variant="light" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg hover:bg-[#F8F6F1] text-[#101D46] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E9E1D4] bg-white text-sm focus:outline-none focus:border-[#101D46]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2.5 rounded-lg bg-[#101D46] text-white cursor-pointer"
                    aria-label="Search"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>

                {/* Quick Cart & Wishlist */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openDrawer();
                    }}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#101D46] text-white text-xs font-bold cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-[#D9A12E]" />
                      {t.nav.cart}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#D9A12E] text-[#101D46] text-[11px]">
                      {itemCount}
                    </span>
                  </button>
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white border border-[#E9E1D4] text-[#101D46] text-xs font-bold"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-[#D9A12E]" />
                      {t.nav.wishlist}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E9E1D4]/60 text-[#101D46] text-[11px]">
                      {wishlistItems.length}
                    </span>
                  </Link>
                </div>

                {/* Primary Navigation Links */}
                <nav className="flex flex-col gap-1 text-sm font-semibold text-[#101D46]">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-lg hover:bg-white transition-colors"
                  >
                    {t.nav.home}
                  </Link>

                  <div>
                    <button
                      type="button"
                      onClick={() => setMobileShopOpen((s) => !s)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between rounded-lg hover:bg-white transition-colors cursor-pointer"
                    >
                      <span>{t.nav.shop}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#D9A12E] transition-transform duration-200 ${
                          mobileShopOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileShopOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden ps-4 space-y-1 pb-2"
                        >
                          <Link
                            to="/shop"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-1.5 rounded-lg text-xs font-bold text-[#D9A12E] hover:bg-white"
                          >
                            {isAr ? 'جميع المنتجات' : 'All Products'}
                          </Link>
                          <Link
                            to="/categories"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-1.5 rounded-lg text-xs font-semibold text-[#101D46] hover:bg-white"
                          >
                            {isAr ? 'جميع الأقسام' : 'All Categories'}
                          </Link>
                          {activeCategories.map((cat) => (
                            <div key={cat.id} className="space-y-0.5">
                              <Link
                                to={`/shop?category=${cat.slug}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block px-3 py-1.5 rounded-lg text-xs font-bold text-[#101D46] hover:bg-white"
                              >
                                {getLocalizedText(cat.translations, locale, 'name')}
                              </Link>
                              {cat.children && cat.children.filter((s) => s.isActive).length > 0 && (
                                <div className="ps-3 border-s border-[#E9E1D4] ms-3 space-y-0.5">
                                  {cat.children
                                    .filter((s) => s.isActive)
                                    .map((sub) => (
                                      <Link
                                        key={sub.id}
                                        to={`/shop?category=${sub.slug}`}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="block px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#292929]/75 hover:text-[#101D46]"
                                      >
                                        {getLocalizedText(sub.translations, locale, 'name')}
                                      </Link>
                                    ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setMobileHotelsOpen((s) => !s)}
                      aria-expanded={mobileHotelsOpen}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between rounded-lg hover:bg-white transition-colors cursor-pointer"
                    >
                      <span>{isAr ? 'الفنادق' : 'Hotels'}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#D9A12E] transition-transform duration-200 ${
                          mobileHotelsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileHotelsOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden ps-4 space-y-1 pb-1"
                        >
                          <Link
                            to="/hotel-partners"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-lg text-xs font-bold text-[#101D46] hover:bg-white"
                          >
                            {isAr ? 'شركاؤنا من الفنادق' : 'Our Hotel Partners'}
                          </Link>
                          <Link
                            to="/hotel-solutions"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-lg text-xs font-bold text-[#101D46] hover:bg-white"
                          >
                            {isAr ? 'مفروشات الفنادق والتصنيع المخصص' : 'Hotel Linen & Custom Manufacturing'}
                          </Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-lg hover:bg-white transition-colors"
                  >
                    {t.nav.about}
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-lg hover:bg-white transition-colors"
                  >
                    {t.nav.contact}
                  </Link>
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-lg hover:bg-white transition-colors flex items-center gap-2"
                  >
                    <User className="w-4 h-4 text-[#D9A12E]" />
                    <span>{user ? user.name : t.nav.account}</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#101D46] text-white flex items-center gap-2 mt-2"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#D9A12E]" />
                      <span>{isAr ? 'لوحة الإدارة' : 'Admin Dashboard'}</span>
                    </Link>
                  )}
                </nav>
              </div>

              {/* Drawer Footer: Language Toggle */}
              <div className="px-5 py-3.5 bg-white border-t border-[#E9E1D4] flex items-center justify-between shrink-0">
                <span className="text-xs font-medium text-neutral-500">
                  {isAr ? 'اللغة' : 'Language'}
                </span>
                <button
                  type="button"
                  onClick={toggleLocale}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E9E1D4] text-xs font-bold text-[#101D46] bg-[#F8F6F1] cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[#D9A12E]" />
                  <span>{locale === 'en' ? 'العربية' : 'English'}</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
