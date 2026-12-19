import { Link, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Banknote,
  Building2,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { CartDrawer } from '../components/common/CartDrawer';
import { StoreHeader } from '../components/layout/StoreHeader';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../services/api';
import type { Category } from '../types';

export function StoreLayout() {
  const { locale, t } = useLanguage();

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

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#282522] overflow-x-clip">
      <StoreHeader categories={categories} settings={cmsData?.settings} />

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
              <li><Link to="/hotel-partners" className="hover:text-white hover:underline underline-offset-4 transition-colors">{locale === 'ar' ? 'شركاؤنا من الفنادق' : 'Hotel Partners'}</Link></li>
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
                <a href="mailto:homestation158@gmail.com" className="hover:text-white transition-colors">
                  homestation158@gmail.com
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
