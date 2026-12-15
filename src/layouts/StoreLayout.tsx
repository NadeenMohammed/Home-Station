import React, { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  Globe,
  Heart,
  LayoutDashboard,
  Mail,
  Menu,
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
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });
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
        className="sticky top-0 z-40 glass-panel border-b border-[#C8B79E]/35"
        onMouseLeave={() => setMegaMenuOpen(false)}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#0D1B4C] hover:bg-[#EEE6D9] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <BrandLogo variant="light" size="md" />
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-semibold text-[#282522] whitespace-nowrap">
            <Link to="/" className="hover:text-[#0D1B4C] transition-colors whitespace-nowrap">
              {t.nav.home}
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setMegaMenuOpen(true)}
            >
              <Link
                to="/shop"
                onClick={() => setMegaMenuOpen(false)}
                className="inline-flex items-center gap-1 hover:text-[#0D1B4C] transition-colors whitespace-nowrap py-6"
              >
                <span>{t.nav.shop}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
              </Link>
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
        {megaMenuOpen && categories.length > 0 && (
          <div
            onMouseEnter={() => setMegaMenuOpen(true)}
            className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#C8B79E]/40 shadow-2xl z-50"
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-8 py-7">
              <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3 mb-5">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#0D1B4C]">
                  {t.home.shopByCategory}
                </span>
                <Link
                  to="/categories"
                  onClick={() => setMegaMenuOpen(false)}
                  className="text-xs font-bold text-[#D99B26] hover:underline"
                >
                  {locale === 'ar' ? 'عرض جميع الأقسام ←' : 'View All Categories →'}
                </Link>
              </div>
              <div className="grid grid-cols-3 lg:grid-cols-6 gap-6">
                {categories.map((cat) => (
                  <div key={cat.id} className="space-y-2.5">
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      onClick={() => setMegaMenuOpen(false)}
                      className="group block space-y-2"
                    >
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F8F5EF] border border-[#EEE6D9]">
                        <img
                          src={cat.imageUrl || '/images/products/bedsheet-set.jpg'}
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
                        {cat.children.map((sub) => (
                          <li key={sub.id}>
                            <Link
                              to={`/shop?category=${sub.slug}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="text-[11px] font-medium text-neutral-500 hover:text-[#0D1B4C] block leading-snug"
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
          </div>
        )}

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#C8B79E]/30 bg-white/95 py-3 px-4">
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
                className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-semibold hover:bg-[#091338]"
              >
                {locale === 'ar' ? 'بحث' : 'Search'}
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#F8F5EF] h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <BrandLogo variant="light" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-xl hover:bg-[#EEE6D9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#C8B79E] bg-white text-sm"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-semibold"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              <nav className="flex flex-col gap-2 text-base font-semibold">
                {[
                  { to: '/', label: t.nav.home },
                  { to: '/shop', label: t.nav.shop },
                  { to: '/categories', label: locale === 'ar' ? 'الأقسام' : 'Categories' },
                  { to: '/track-order', label: t.nav.trackOrder },
                  { to: '/wishlist', label: t.nav.wishlist },
                  { to: '/account', label: t.nav.account },
                  { to: '/about', label: t.nav.about },
                  { to: '/contact', label: t.nav.contact },
                  ...(isAdmin ? [{ to: '/admin', label: t.nav.admin }] : []),
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-2.5 rounded-xl hover:bg-[#EEE6D9] text-[#0D1B4C]"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#C8B79E]/40 text-xs text-[#282522]/75 space-y-2">
              <p className="font-semibold text-[#0D1B4C]">01098336319</p>
              <p>homestation158@gmail.com</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#0D1B4C] text-white mt-16 border-t-4 border-[#D99B26]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          <div className="space-y-4">
            <BrandLogo variant="dark" size="lg" />
            <p className="text-sm text-white/75 leading-relaxed">{t.footer.aboutText}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="https://www.facebook.com/homestat1on?rdid=uprXbXKtPeh29w5R"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] text-xs font-semibold transition-colors"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com/home.station23"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] text-xs font-semibold transition-colors"
              >
                Instagram
              </a>
              <a
                href="https://www.threads.com/@home.station23?xmt=AQG0C1aPNMJJPBT7MjMnMPEo11TdE6b8JKYCb6bI1BfHNWQ"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#D99B26] hover:text-[#0D1B4C] text-xs font-semibold transition-colors"
                aria-label="Home Station on Threads"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.18c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
                </svg>
                <span>Threads</span>
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.quickLinks}</h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/shop" className="hover:text-white">{t.nav.shop}</Link></li>
              <li><Link to="/about" className="hover:text-white">{t.footer.aboutUs}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{t.footer.contactUs}</Link></li>
              <li><Link to="/track-order" className="hover:text-white">{t.nav.trackOrder}</Link></li>
              <li><Link to="/faq" className="hover:text-white">{t.footer.faq}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.policies}</h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link to="/shipping-policy" className="hover:text-white">{t.footer.shippingPolicy}</Link></li>
              <li><Link to="/return-policy" className="hover:text-white">{t.footer.returnPolicy}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white">{t.footer.privacyPolicy}</Link></li>
              <li><Link to="/terms" className="hover:text-white">{t.footer.terms}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-base text-[#D99B26] mb-4">{t.footer.contactInfo}</h4>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D99B26] shrink-0" />
                <a href="tel:01098336319" className="hover:text-white" dir="ltr">
                  01098336319
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D99B26] shrink-0" />
                <a href="mailto:homestation158@gmail.com" className="hover:text-white">
                  homestation158@gmail.com
                </a>
              </li>
              <li className="pt-2">
                <a
                  href="https://wa.me/201098336319"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D99B26] text-[#0D1B4C] font-bold text-xs hover:bg-[#E8B857] transition-colors"
                >
                  {locale === 'ar' ? 'تواصل واتساب الآن' : 'Chat on WhatsApp'}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-white/60">
          © {new Date().getFullYear()} Home Station — {t.footer.rights}
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
