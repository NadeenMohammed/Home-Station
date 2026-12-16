import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  Building2,
  ChevronDown,
  CreditCard,
  Globe,
  Heart,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { CartDrawer } from '../components/common/CartDrawer';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';
import type { Category } from '../types';
import { getLocalizedText } from '../i18n/translations';

export function StoreLayout() {
  const { locale, toggleLocale, t } = useLanguage();
  const { itemCount, openDrawer } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const headerRef = useRef<HTMLElement | null>(null);

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [mobileCareOpen, setMobileCareOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaMenuOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMegaMenuOpen(false);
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
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: cmsData } = useQuery({
    queryKey: ['cms-home'],
    queryFn: () => apiFetch<{ settings?: Record<string, string> }>('/api/cms'),
  });
  const paymobReady = cmsData?.settings?.paymob_ready === 'true';
  const categories = catData?.categories || [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#282522] overflow-x-clip">
      {/* Announcement Bar */}
      <div className="bg-[#0D1B4C] text-white text-xs sm:text-[13px] py-2 px-4 text-center font-medium tracking-wide border-b border-[#D99B26]/30">
        <span className="inline-flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D99B26]" />
          {locale === 'ar'
            ? 'اكتشف أساسيات غرفة النوم المصممة لتجعل منزلك أكثر ترحيباً. تسوق المجموعة.'
            : 'Discover bedroom essentials designed to make home feel even more welcoming. Shop the collection.'}
        </span>
      </div>

      {/* Main Sticky Header */}
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 transition-all duration-300 border-b ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md shadow-md border-[#C8B79E]/45'
            : 'glass-panel border-[#C8B79E]/35'
        }`}
        onMouseLeave={() => setMegaMenuOpen(false)}
      >
        <div
          className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 ${
            scrolled ? 'h-14 sm:h-16' : 'h-16 sm:h-20'
          }`}
        >
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-xl text-[#0D1B4C] hover:bg-[#EEE6D9] shrink-0 transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <BrandLogo variant="light" size="md" />
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-semibold text-[#282522] whitespace-nowrap">
            <Link to="/" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {t.nav.home}
            </Link>
            <div
              className="relative flex items-center"
              onMouseEnter={() => setMegaMenuOpen(true)}
            >
              <Link
                to="/shop"
                onClick={() => setMegaMenuOpen(false)}
                className={`inline-flex items-center gap-1 hover:text-[#0D1B4C] transition-colors whitespace-nowrap py-5 ${
                  location.pathname === '/shop' ? 'text-[#0D1B4C] font-bold' : ''
                }`}
              >
                <span>{t.nav.shop}</span>
              </Link>
              <button
                type="button"
                onClick={() => setMegaMenuOpen((o) => !o)}
                className="p-1 text-[#0D1B4C] hover:text-[#D99B26] transition-colors cursor-pointer"
                aria-label="Toggle shop categories menu"
                aria-expanded={megaMenuOpen}
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${megaMenuOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <Link to="/shop?category=bed-sheet" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {locale === 'ar' ? 'ملايات السرير' : 'Bed Sheet'}
            </Link>
            <Link to="/shop?category=quilt-cover" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {locale === 'ar' ? 'أغطية اللحاف' : 'Quilt Cover'}
            </Link>
            <Link to="/track-order" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {t.nav.trackOrder}
            </Link>
            <Link to="/about" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {t.nav.about}
            </Link>
            <Link to="/contact" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {t.nav.contact}
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              className="p-2 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C] transition-colors"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#C8B79E]/60 hover:border-[#0D1B4C] text-xs font-bold text-[#0D1B4C] bg-white/80 transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-semibold hover:bg-[#091338] whitespace-nowrap"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#D99B26]" />
                <span>{locale === 'ar' ? 'الإدارة' : 'Admin'}</span>
              </Link>
            )}

            <Link
              to="/account"
              className="hidden sm:inline-flex p-2 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C] transition-colors"
              aria-label={t.nav.account}
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              to="/wishlist"
              className="hidden sm:inline-flex relative p-2 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C] transition-colors"
              aria-label={t.nav.wishlist}
            >
              <Heart className="w-5 h-5" />
              {wishlistItems.length > 0 && (
                <span className="absolute -top-0.5 -end-0.5 w-4 h-4 rounded-full bg-[#D99B26] text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-xl bg-[#0D1B4C] text-white hover:bg-[#091338] transition-colors shadow-sm cursor-pointer"
              aria-label={t.nav.cart}
            >
              <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
              <span className="text-xs font-bold">{itemCount}</span>
            </button>
          </div>
        </div>

        {/* Full-Width Shop Mega Menu (anchored cleanly to header bottom with zero hover gap) */}
        <AnimatePresence>
          {megaMenuOpen && categories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              onMouseEnter={() => setMegaMenuOpen(true)}
              className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#C8B79E]/40 shadow-2xl z-50"
            >
              <div className="max-w-7xl mx-auto px-6 lg:px-8 py-7">
                <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3 mb-5">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-[#0D1B4C]">
                    {t.home.shopByCategory}
                  </span>
                  <div className="flex items-center gap-5">
                    <Link
                      to="/shop"
                      onClick={() => setMegaMenuOpen(false)}
                      className="text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26] transition-colors"
                    >
                      {locale === 'ar' ? 'عرض جميع المنتجات ←' : 'View All Products →'}
                    </Link>
                    <Link
                      to="/categories"
                      onClick={() => setMegaMenuOpen(false)}
                      className="text-xs font-bold text-[#D99B26] hover:underline"
                    >
                      {locale === 'ar' ? 'عرض جميع الأقسام ←' : 'View All Categories →'}
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-6">
                  {categories
                    .filter((cat) => cat.isActive)
                    .map((cat) => (
                      <div key={cat.id} className="space-y-2.5">
                        <Link
                          to={`/shop?category=${cat.slug}`}
                          onClick={() => setMegaMenuOpen(false)}
                          className="group block space-y-2"
                        >
                          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F8F5EF] border border-[#EEE6D9]">
                            <img
                              src={cat.imageUrl || '/uploads/products/aurelia-percale-sheet-set.webp'}
                              alt=""
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <p className="font-bold text-xs text-[#0D1B4C] group-hover:text-[#D99B26] transition-colors">
                            {getLocalizedText(cat.translations, locale, 'name')}
                          </p>
                        </Link>
                        {cat.children && cat.children.length > 0 && (
                          <ul className="space-y-1 border-s border-[#EEE6D9] ps-2.5">
                            {cat.children
                              .filter((sub) => sub.isActive)
                              .map((sub) => (
                                <li key={sub.id}>
                                  <Link
                                    to={`/shop?category=${sub.slug}`}
                                    onClick={() => setMegaMenuOpen(false)}
                                    className="text-[11px] font-medium text-neutral-500 hover:text-[#0D1B4C] block leading-snug transition-colors"
                                  >
                                    {getLocalizedText(sub.translations, locale, 'name')}
                                  </Link>
                                </li>
                              ))}
                          </ul>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[#C8B79E]/30 bg-white/95"
            >
              <div className="py-3 px-4">
                <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    autoFocus
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#C8B79E] bg-[#F8F5EF] text-sm focus:outline-none focus:border-[#0D1B4C]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-semibold hover:bg-[#091338] cursor-pointer"
                  >
                    {locale === 'ar' ? 'بحث' : 'Search'}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: locale === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: locale === 'ar' ? '100%' : '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-80 max-w-[86vw] bg-[#F8F5EF] h-full shadow-2xl flex flex-col z-10 border-e border-[#C8B79E]/40"
              aria-label="Mobile Navigation"
            >
              {/* Drawer Header */}
              <div className="px-5 py-4 bg-white border-b border-[#C8B79E]/35 flex items-center justify-between shrink-0">
                <BrandLogo variant="light" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#C8B79E] bg-white text-sm focus:outline-none focus:border-[#0D1B4C]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-semibold cursor-pointer"
                    aria-label="Search"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>

                {/* Quick Cart & Wishlist Cards */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openDrawer();
                    }}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-[#D99B26]" />
                      {t.nav.cart}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#D99B26] text-[#0D1B4C] text-[11px]">
                      {itemCount}
                    </span>
                  </button>
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-[#C8B79E]/60 text-[#0D1B4C] text-xs font-bold"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-[#D99B26]" />
                      {t.nav.wishlist}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EEE6D9] text-[#0D1B4C] text-[11px]">
                      {wishlistItems.length}
                    </span>
                  </Link>
                </div>

                {/* Primary Navigation + Accordions */}
                <nav className="flex flex-col gap-1 text-sm font-bold text-[#0D1B4C]">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-[#EEE6D9] transition-colors"
                  >
                    {t.nav.home}
                  </Link>

                  {/* Expandable Shop & Categories Accordion */}
                  <div className="rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setMobileShopOpen((s) => !s)}
                      className="w-full px-3.5 py-3 flex items-center justify-between rounded-xl hover:bg-[#EEE6D9] transition-colors cursor-pointer"
                    >
                      <span>{t.nav.shop}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#D99B26] transition-transform duration-200 ${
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
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden ps-4 space-y-1 pb-2"
                        >
                          <Link
                            to="/shop"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#D99B26] hover:bg-[#EEE6D9]"
                          >
                            {locale === 'ar' ? 'جميع المنتجات' : 'All Products'}
                          </Link>
                          <Link
                            to="/categories"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#0D1B4C] hover:bg-[#EEE6D9]"
                          >
                            {locale === 'ar' ? 'كل الأقسام' : 'All Categories'}
                          </Link>
                          {categories.map((cat) => (
                            <div key={cat.id} className="space-y-0.5">
                              <Link
                                to={`/shop?category=${cat.slug}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block px-3 py-1.5 rounded-lg text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9]"
                              >
                                {getLocalizedText(cat.translations, locale, 'name')}
                              </Link>
                              {cat.children && cat.children.length > 0 && (
                                <div className="ps-3 border-s border-[#C8B79E]/50 ms-3 space-y-0.5">
                                  {cat.children.map((sub) => (
                                    <Link
                                      key={sub.id}
                                      to={`/shop?category=${sub.slug}`}
                                      onClick={() => setMobileMenuOpen(false)}
                                      className="block px-2 py-1 text-[11px] font-medium text-neutral-600 hover:text-[#0D1B4C]"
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

                  {/* Expandable Customer Care Accordion */}
                  <div className="rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setMobileCareOpen((s) => !s)}
                      className="w-full px-3.5 py-3 flex items-center justify-between rounded-xl hover:bg-[#EEE6D9] transition-colors cursor-pointer"
                    >
                      <span>{locale === 'ar' ? 'خدمة العملاء' : 'Customer Care'}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#D99B26] transition-transform duration-200 ${
                          mobileCareOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileCareOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden ps-4 space-y-1 pb-2 text-xs font-semibold text-neutral-700"
                        >
                          <Link to="/faq" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-[#EEE6D9]">
                            {t.footer.faq}
                          </Link>
                          <Link to="/shipping-policy" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-[#EEE6D9]">
                            {t.footer.shippingPolicy}
                          </Link>
                          <Link to="/return-policy" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-[#EEE6D9]">
                            {t.footer.returnPolicy}
                          </Link>
                          <Link to="/privacy-policy" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-[#EEE6D9]">
                            {t.footer.privacyPolicy}
                          </Link>
                          <Link to="/terms" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-[#EEE6D9]">
                            {t.footer.terms}
                          </Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <Link
                    to="/track-order"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-[#EEE6D9] transition-colors"
                  >
                    {t.nav.trackOrder}
                  </Link>
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-[#EEE6D9] transition-colors"
                  >
                    {t.nav.about}
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-[#EEE6D9] transition-colors"
                  >
                    {t.nav.contact}
                  </Link>
                </nav>

                {/* Auth / Account Section */}
                <div className="pt-2 border-t border-[#C8B79E]/40 space-y-2">
                  {user ? (
                    <>
                      <Link
                        to="/account"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white border border-[#C8B79E]/50"
                      >
                        <User className="w-4 h-4 text-[#D99B26]" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0D1B4C] truncate">{user.name}</p>
                          <p className="text-[11px] text-neutral-500 truncate">{user.email}</p>
                        </div>
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#D99B26]" />
                          <span>{t.nav.admin}</span>
                        </Link>
                      )}
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        to="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="py-2.5 px-3 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold text-center"
                      >
                        {locale === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMobileMenuOpen(false)}
                        className="py-2.5 px-3 rounded-xl border border-[#0D1B4C] text-[#0D1B4C] text-xs font-bold text-center"
                      >
                        {locale === 'ar' ? 'حساب جديد' : 'Register'}
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="px-5 py-3.5 bg-white border-t border-[#C8B79E]/40 text-xs text-[#282522]/75 flex items-center justify-between shrink-0">
                <a href="tel:01098336319" className="font-bold text-[#0D1B4C]" dir="ltr">
                  01098336319
                </a>
                <a
                  href="https://wa.me/201098336319"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-700 font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#0D1B4C] text-white mt-16 border-t-4 border-[#D99B26]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.35 }}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10"
        >
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <BrandLogo variant="dark" size="lg" />
            <p className="text-sm text-white/75 leading-relaxed">{t.footer.aboutText}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="https://www.facebook.com/homestat1on?rdid=uprXbXKtPeh29w5R"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] hover:-translate-y-0.5 text-xs font-semibold transition-all"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com/home.station23"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] hover:-translate-y-0.5 text-xs font-semibold transition-all"
              >
                Instagram
              </a>
              <a
                href="https://www.threads.com/@home.station23?xmt=AQG0C1aPNMJJPBT7MjMnMPEo11TdE6b8JKYCb6bI1BfHNWQ"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] hover:-translate-y-0.5 text-xs font-semibold transition-all"
                aria-label="Home Station on Threads"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.18c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
                </svg>
                <span>Threads</span>
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.quickLinks}</h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.nav.home}</Link></li>
              <li><Link to="/shop" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.nav.shop}</Link></li>
              <li><Link to="/categories" className="hover:text-white hover:underline underline-offset-4 transition-colors">{locale === 'ar' ? 'الأقسام' : 'Categories'}</Link></li>
              <li><Link to="/about" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.aboutUs}</Link></li>
              <li><Link to="/contact" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.contactUs}</Link></li>
            </ul>
          </div>

          {/* Column 3: Customer Care */}
          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.policies}</h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/shipping-policy" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.shippingPolicy}</Link></li>
              <li><Link to="/return-policy" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.returnPolicy}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.privacyPolicy}</Link></li>
              <li><Link to="/terms" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.terms}</Link></li>
              <li><Link to="/faq" className="hover:text-white hover:underline underline-offset-4 transition-colors">{t.footer.faq}</Link></li>
            </ul>
          </div>

          {/* Column 4: Contact Info */}
          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.contactInfo}</h4>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D99B26] shrink-0" />
                <a href="tel:01098336319" className="hover:text-white transition-colors" dir="ltr">
                  01098336319
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D99B26] shrink-0" />
                <a href="mailto:info@homestation-eg.com" className="hover:text-white transition-colors">
                  info@homestation-eg.com
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-xs text-white/65">
                <Mail className="w-4 h-4 text-[#D99B26] shrink-0" />
                <a href="mailto:orders@homestation-eg.com" className="hover:text-white transition-colors">
                  orders@homestation-eg.com
                </a>
              </li>
              <li className="pt-2">
                <a
                  href="https://wa.me/201098336319"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D99B26] text-[#0D1B4C] font-bold text-xs hover:bg-[#E8B857] transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{locale === 'ar' ? 'تواصل واتساب الآن' : 'Chat on WhatsApp'}</span>
                </a>
              </li>
            </ul>
          </div>
        </motion.div>

        <div className="border-t border-white/10 py-5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75 text-center sm:text-start">
            <p>
              © {new Date().getFullYear()} Home Station. All Rights Reserved. Developed by{' '}
              <a
                href="https://marketingpixel.net/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#D99B26] hover:text-[#E8B857] underline underline-offset-4 transition-colors"
              >
                Marketing Pixel
              </a>
              .
            </p>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-white/85 font-semibold">
                <Banknote className="w-3.5 h-3.5 text-[#D99B26]" />
                {locale === 'ar' ? 'الدفع عند الاستلام' : 'Cash on Delivery'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-white/85 font-semibold">
                <Building2 className="w-3.5 h-3.5 text-[#D99B26]" />
                {locale === 'ar' ? 'تحويل بنكي' : 'Bank Transfer'}
              </span>
              {paymobReady && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 text-white/85 font-semibold">
                  <CreditCard className="w-3.5 h-3.5 text-[#D99B26]" />
                  {locale === 'ar' ? 'الدفع الإلكتروني (Paymob)' : 'Paymob'}
                </span>
              )}
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
