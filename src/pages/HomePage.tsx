import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Instagram,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Banner, Category, Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';
import { useToast } from '../contexts/ToastContext';

export function HomePage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const categorySliderRef = useRef<HTMLDivElement | null>(null);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: prodData, isLoading: loadingProducts, isError: productsError } = useQuery({
    queryKey: ['home-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?limit=20'),
  });

  const { data: cmsData } = useQuery({
    queryKey: ['cms-home'],
    queryFn: () => apiFetch<{ banners: Banner[]; settings?: Record<string, string> }>('/api/cms'),
  });

  useEffect(() => {
    const s = cmsData?.settings;
    if (!s) return;

    const title = locale === 'ar' ? s.home_seo_title_ar || s.home_seo_title_en : s.home_seo_title_en || s.home_seo_title_ar;
    const desc =
      locale === 'ar'
        ? s.home_seo_description_ar || s.home_seo_description_en
        : s.home_seo_description_en || s.home_seo_description_ar;
    const keywords =
      locale === 'ar'
        ? s.home_seo_keywords_ar || s.home_seo_keywords_en
        : s.home_seo_keywords_en || s.home_seo_keywords_ar;
    const ogImage = s.home_og_image;

    if (title) document.title = title;

    const setMeta = (attr: 'name' | 'property', key: string, value?: string) => {
      if (!value) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setMeta('name', 'description', desc);
    setMeta('name', 'keywords', keywords);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:image', ogImage);
  }, [cmsData?.settings, locale]);

  const categories = catData?.categories || [];
  const products = prodData?.products || [];
  const banners = cmsData?.banners || [];

  const heroBanner = banners.find((b) => b.placement === 'HERO' && b.isActive);
  const promoBanner = banners.find((b) => b.placement === 'PROMO_MID' && b.isActive);
  const igBanners = banners.filter((b) => b.placement === 'INSTAGRAM' && b.isActive);

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 8);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const specialOffers = products.filter((p) => p.salePrice !== null).slice(0, 4);

  const heroSlides =
    products.length >= 3
      ? [
          {
            titleEn: heroBanner ? heroBanner.titleEn : t.home.heroTitle,
            titleAr: heroBanner ? heroBanner.titleAr : t.home.heroTitle,
            subtitleEn: heroBanner?.subtitleEn || t.home.heroSubtitle,
            subtitleAr: heroBanner?.subtitleAr || t.home.heroSubtitle,
            image: '/uploads/banners/hero-slide-1.jpg',
            product: products[0],
          },
          {
            titleEn: 'The Finishing Touch Your Bedroom Deserves.',
            titleAr: 'اللمسة الأخيرة التي تستحقها غرفة نومك.',
            subtitleEn: 'Soft, layered bedding and tactile textures for calm, restful nights.',
            subtitleAr: 'مفروشات ناعمة متعددة الطبقات تمنحك ليالي هادئة ومريحة.',
            image: '/uploads/banners/hero-slide-2.jpg',
            product: products[1],
          },
          {
            titleEn: 'Hotel-Grade Linens & Bath Essentials',
            titleAr: 'بياضات ومناشف فندقية فاخرة',
            subtitleEn: 'Crisp cotton sheets and plush folded towels crafted for everyday comfort.',
            subtitleAr: 'ملايات قطنية ناعمة وفوط فاخرة مصممة للراحة اليومية.',
            image: '/uploads/banners/hero-slide-3.jpg',
            product: products[2],
          },
        ]
      : [
          {
            titleEn: heroBanner ? heroBanner.titleEn : t.home.heroTitle,
            titleAr: heroBanner ? heroBanner.titleAr : t.home.heroTitle,
            subtitleEn: heroBanner?.subtitleEn || t.home.heroSubtitle,
            subtitleAr: heroBanner?.subtitleAr || t.home.heroSubtitle,
            image: '/uploads/banners/hero-slide-1.jpg',
            product: null as Product | null,
          },
        ];

  const activeSlide = heroSlides[heroIdx % heroSlides.length];
  const nextSlide = heroSlides[(heroIdx + 1) % heroSlides.length];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNewsletter(true);
    try {
      await apiFetch('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim(), locale }),
      });
      showToast(t.home.subscribedMsg, 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  return (
    <div>
      {/* HERO SLIDER SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
        <div className="relative rounded-[2rem] overflow-hidden bg-[#0D1B4C] text-white shadow-2xl min-h-[480px] lg:min-h-[560px] flex flex-col justify-between p-6 sm:p-12 lg:p-14">
          <AnimatePresence mode="wait">
            <motion.img
              key={activeSlide.image}
              src={activeSlide.image}
              alt="Home Station Luxury Bedding"
              initial={{ opacity: 0.5, scale: 1.03 }}
              animate={{ opacity: 0.9, scale: 1 }}
              exit={{ opacity: 0.5 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B4C]/75 via-[#0d1b4c3b]/65 to-transparent rtl:bg-gradient-to-l" />

          <div className="relative z-10 max-w-2xl space-y-5 pt-2">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-[#D99B26]/50 text-[#E8B857] text-xs font-bold tracking-widest uppercase"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.home.heroBadge}
            </motion.span>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.15] tracking-tight">
              {locale === 'ar' ? activeSlide.titleAr : activeSlide.titleEn}
            </h1>

            <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
              {locale === 'ar' ? activeSlide.subtitleAr : activeSlide.subtitleEn}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#D99B26] hover:bg-[#E8B857] text-[#0D1B4C] font-bold text-sm shadow-lg transition-all"
              >
                <span>{t.home.shopNow}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
              <Link
                to="/shop?sale=true"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white font-semibold text-sm transition-all"
              >
                {t.home.exploreOffers}
              </Link>
            </div>
          </div>

          {/* Bottom Slider Controls ("Next Up" + Thumbnail Switchers) */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 pt-8">
            {activeSlide.product ? (
              <Link
                to={`/product/${activeSlide.product.slug}`}
                className="hidden sm:flex items-center gap-3 glass-navy rounded-2xl px-3.5 py-2.5 border border-white/15 hover:border-[#D99B26] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-white/90 text-[#0D1B4C] flex items-center justify-center shrink-0">
                  <Play className="w-3.5 h-3.5 fill-current" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white line-clamp-1 max-w-[180px]">
                    {getLocalizedText(activeSlide.product.translations, locale, 'name')}
                  </p>
                  <p className="text-xs font-extrabold text-[#D99B26]">
                    {Number(activeSlide.product.salePrice ?? activeSlide.product.regularPrice).toLocaleString()} {t.currency}
                  </p>
                </div>
              </Link>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setHeroIdx((i) => (i + 1) % heroSlides.length)}
                className="flex items-center gap-3 ps-2 pe-3 py-1.5 rounded-full bg-[#091338]/90 backdrop-blur-md border border-white/15 hover:border-[#D99B26] transition-all shadow-xl cursor-pointer"
              >
                <img
                  src={nextSlide.image}
                  alt=""
                  className="w-11 h-8 rounded-full object-cover"
                />
                <div className="text-start">
                  <p className="text-[10px] uppercase tracking-wider text-[#D99B26] font-bold">
                    {locale === 'ar' ? 'التالي' : 'Next Up'}
                  </p>
                  <p className="text-xs font-bold text-white line-clamp-1 max-w-[140px]">
                    {locale === 'ar' ? nextSlide.titleAr : nextSlide.titleEn}
                  </p>
                </div>
                <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white">
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </span>
              </button>

              <div className="flex items-center gap-1.5">
                {heroSlides.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                      idx === heroIdx % heroSlides.length
                        ? 'border-[#D99B26] scale-110 shadow-lg'
                        : 'border-white/40 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={s.image} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND BENEFITS — Sleek Unified Feature Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="rounded-3xl bg-white border border-[#C8B79E]/40 shadow-sm overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#EEE6D9]">
          {[
            { icon: Award, title: t.home.benefits.cottonTitle, desc: t.home.benefits.cottonDesc, num: '01' },
            { icon: Truck, title: t.home.benefits.shippingTitle, desc: t.home.benefits.shippingDesc, num: '02' },
            { icon: ShieldCheck, title: t.home.benefits.codTitle, desc: t.home.benefits.codDesc, num: '03' },
            { icon: Headphones, title: t.home.benefits.supportTitle, desc: t.home.benefits.supportDesc, num: '04' },
          ].map((b, idx) => (
            <div
              key={idx}
              className="group p-6 hover:bg-[#F8F5EF]/70 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#EEE6D9] group-hover:bg-[#0D1B4C] text-[#0D1B4C] group-hover:text-[#D99B26] flex items-center justify-center transition-colors">
                  <b.icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold tracking-widest text-[#C8B79E] group-hover:text-[#D99B26] transition-colors">
                  {b.num}
                </span>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-[#0D1B4C]">{b.title}</h3>
                <p className="text-xs text-[#282522]/70 mt-1.5 leading-relaxed">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SHOP BY CATEGORY — 4-Card Horizontal Slider */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
              {t.home.shopByCategory}
            </h2>
            <p className="text-sm text-[#282522]/70 mt-1">{t.home.shopByCategorySub}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => categorySliderRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
              className="w-9 h-9 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow-xs transition-colors"
              aria-label="Previous categories"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => categorySliderRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
              className="w-9 h-9 rounded-full bg-white border border-[#C8B79E] text-[#0D1B4C] hover:bg-[#0D1B4C] hover:text-white flex items-center justify-center shadow-xs transition-colors"
              aria-label="Next categories"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
            <Link
              to="/categories"
              className="text-sm font-bold text-[#0D1B4C] hover:text-[#D99B26] inline-flex items-center gap-1 ms-2"
            >
              <span>{t.home.viewAll}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>

        <div
          ref={categorySliderRef}
          className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2"
        >
          {categories.map((cat) => {
            const name = getLocalizedText(cat.translations, locale, 'name');
            const count = cat._count?.products ?? 0;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group relative shrink-0 w-[calc(50%-0.625rem)] lg:w-[calc(25%-0.9375rem)] snap-start aspect-[3/4] rounded-3xl overflow-hidden bg-[#0D1B4C] shadow-md hover:shadow-xl transition-all duration-300"
              >
                <img
                  src={cat.imageUrl || '/images/products/bedsheet-set.jpg'}
                  alt={name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B4C]/95 via-[#0D1B4C]/30 to-transparent" />
                <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                  <div className="flex justify-end">
                    <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md text-white group-hover:bg-[#D99B26] group-hover:text-[#0D1B4C] flex items-center justify-center transition-colors">
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#E8B857]">
                      {count} {locale === 'ar' ? 'منتجات' : 'items'}
                    </p>
                    <h3 className="font-extrabold text-sm sm:text-base text-white mt-0.5 leading-snug">
                      {name}
                    </h3>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {productsError && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            {locale === 'ar'
              ? 'قاعدة البيانات غير متصلة حالياً. يرجى ضبط DATABASE_URL وتشغيل السيرفر.'
              : 'Database not connected yet. Ensure DATABASE_URL is configured and the API server is running.'}
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS (2-row grid: up to 8 products) */}
      <ProductSection
        title={t.home.featuredProducts}
        subtitle={t.home.featuredSub}
        products={featuredProducts.length >= 8 ? featuredProducts : products.slice(0, 8)}
        loading={loadingProducts}
        link="/shop?featured=true"
        viewAllLabel={t.home.viewAll}
        onQuickView={setQuickViewProduct}
      />

      {/* PROMO BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="rounded-3xl bg-[#0D1B4C] text-white overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-xl">
          <div className="p-8 sm:p-12 flex flex-col justify-center space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[#D99B26]">
              {locale === 'ar' ? 'عرض حصري' : 'LIMITED SEASONAL OFFER'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              {promoBanner
                ? locale === 'ar'
                  ? promoBanner.titleAr
                  : promoBanner.titleEn
                : locale === 'ar'
                  ? 'مجموعة المفروشات الفندقية — خصم حتى 20%'
                  : 'Hotel Bedding Collection — Up to 20% Off'}
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              {promoBanner
                ? locale === 'ar'
                  ? promoBanner.subtitleAr
                  : promoBanner.subtitleEn
                : locale === 'ar'
                  ? 'جدد غرفة نومك بأطقم قطن مصري 400 فتلة وألحفة فاخرة.'
                  : 'Upgrade your sleep sanctuary with 400 TC Egyptian cotton sheets and baffle-box quilts.'}
            </p>
            <div className="pt-2">
              <Link
                to={promoBanner?.ctaLink || '/shop?sale=true'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D99B26] text-[#0D1B4C] font-bold text-sm hover:bg-[#E8B857] transition-colors"
              >
                <span>{t.home.exploreOffers}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
          <div className="min-h-[260px] bg-[#EEE6D9]">
            <img
              src={promoBanner?.imageUrl || '/images/products/duvet-set.jpg'}
              alt="Promotional Collection"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      <ProductSection
        title={t.home.bestSellers}
        products={bestSellers.length ? bestSellers : products.slice(0, 4)}
        loading={loadingProducts}
        link="/shop?sort=popular"
        viewAllLabel={t.home.viewAll}
        onQuickView={setQuickViewProduct}
      />

      {/* NEW ARRIVALS */}
      <ProductSection
        title={t.home.newArrivals}
        products={newArrivals.length ? newArrivals : products.slice(0, 4)}
        loading={loadingProducts}
        link="/shop?sort=newest"
        viewAllLabel={t.home.viewAll}
        onQuickView={setQuickViewProduct}
      />

      {/* SPECIAL OFFERS */}
      {specialOffers.length > 0 && (
        <ProductSection
          title={t.home.specialOffers}
          products={specialOffers}
          loading={loadingProducts}
          link="/shop?sale=true"
          viewAllLabel={t.home.viewAll}
          onQuickView={setQuickViewProduct}
        />
      )}

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C] text-center mb-8">
          {t.home.testimonialsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: locale === 'ar' ? 'نادية حسن — القاهرة' : 'Nadia Hassan — Cairo',
              text:
                locale === 'ar'
                  ? 'خامة القطن المصري ممتازة جداً وناعمة، التغليف شيك والتوصيل كان في الموعد بالظبط.'
                  : 'The 400 TC Egyptian cotton sheet set feels like a five-star hotel. Packaging and delivery in New Cairo were flawless.',
            },
            {
              name: locale === 'ar' ? 'عمر طارق — الشيخ زايد' : 'Omar Tarek — Sheikh Zayed',
              text:
                locale === 'ar'
                  ? 'اللحاف الشتوي دافئ وخفيف ومخدات الميموري فوم مريحة جداً للرقبة.'
                  : 'The winter baffle-box quilt is warm without feeling heavy, and the memory foam pillows transformed my sleep.',
            },
            {
              name: locale === 'ar' ? 'سلمى محمود — الإسكندرية' : 'Salma Mahmoud — Alexandria',
              text:
                locale === 'ar'
                  ? 'طقم الروب والفوط خامته تحفة وألوانه ثابتة بعد الغسيل. تجربة شراء رائعة!'
                  : 'Ordered the waffle bathrobe and towel set — super absorbent and luxurious. Will definitely order again!',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-3"
            >
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-4 h-4 fill-[#D99B26] text-[#D99B26]" />
                ))}
              </div>
              <p className="text-sm text-[#282522]/85 leading-relaxed">"{item.text}"</p>
              <p className="text-xs font-bold text-[#0D1B4C]">{item.name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* INSTAGRAM GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0D1B4C] flex items-center gap-2.5">
              <Instagram className="w-6 h-6 text-[#D99B26]" />
              <span>{t.home.instagramTitle}</span>
            </h2>
            <p className="text-sm text-[#282522]/70 mt-1">{t.home.instagramSub}</p>
          </div>
          <a
            href="https://www.instagram.com/home.station23"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-bold text-[#0D1B4C] hover:text-[#D99B26]"
          >
            @home.station23 →
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(igBanners.length > 0
            ? igBanners
            : [
                { id: 1, imageUrl: '/images/hero-bedroom.jpg', titleEn: 'Morning Linen', ctaLink: 'https://www.instagram.com/home.station23' },
                { id: 2, imageUrl: '/images/products/bedsheet-set.jpg', titleEn: 'Egyptian Cotton', ctaLink: 'https://www.instagram.com/home.station23' },
                { id: 3, imageUrl: '/images/products/duvet-set.jpg', titleEn: 'Gold Piped Duvet', ctaLink: 'https://www.instagram.com/home.station23' },
                { id: 4, imageUrl: '/images/products/towels-bathrobe.jpg', titleEn: 'Spa Collection', ctaLink: 'https://www.instagram.com/home.station23' },
              ]
          ).map((ig) => (
            <a
              key={ig.id}
              href={ig.ctaLink || 'https://www.instagram.com/home.station23'}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-square rounded-2xl overflow-hidden bg-[#EEE6D9]"
            >
              <img
                src={ig.imageUrl}
                alt={ig.titleEn}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-[#0D1B4C]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Instagram className="w-7 h-7 text-white" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-[#EEE6D9] rounded-3xl p-8 sm:p-12 text-center border border-[#C8B79E]/40 space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
            {t.home.newsletterTitle}
          </h2>
          <p className="text-sm text-[#282522]/75 max-w-lg mx-auto">{t.home.newsletterSub}</p>
          <form onSubmit={handleNewsletter} className="max-w-md mx-auto flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder={t.home.newsletterPlaceholder}
              className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C]"
            />
            <button
              type="submit"
              disabled={submittingNewsletter}
              className="px-6 py-3 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {t.home.subscribe}
            </button>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}

function ProductSection({
  title,
  subtitle,
  products,
  loading,
  link,
  viewAllLabel,
  onQuickView,
}: {
  title: string;
  subtitle?: string;
  products: Product[];
  loading: boolean;
  link: string;
  viewAllLabel: string;
  onQuickView: (p: Product) => void;
}) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">{title}</h2>
          {subtitle && <p className="text-sm text-[#282522]/70 mt-1">{subtitle}</p>}
        </div>
        <Link
          to={link}
          className="text-sm font-bold text-[#0D1B4C] hover:text-[#D99B26] inline-flex items-center gap-1"
        >
          <span>{viewAllLabel}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-[#C8B79E]/30 animate-pulse space-y-3">
              <div className="aspect-square bg-[#EEE6D9] rounded-xl" />
              <div className="h-4 bg-[#EEE6D9] rounded w-3/4" />
              <div className="h-4 bg-[#EEE6D9] rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onQuickView={onQuickView} />
          ))}
        </div>
      )}
    </section>
  );
}
