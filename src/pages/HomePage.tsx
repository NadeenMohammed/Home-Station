import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Instagram,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Banner, Category, Product, Review } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { ProductCard } from '../components/common/ProductCard';
import { QuickViewModal } from '../components/common/QuickViewModal';
import { useToast } from '../contexts/ToastContext';

export function HomePage() {
  const { locale, t } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const [curatedTab, setCuratedTab] = useState<'bestsellers' | 'new'>('bestsellers');

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: prodData, isLoading: loadingProducts, isError: productsError } = useQuery({
    queryKey: ['home-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?limit=24'),
  });

  const { data: cmsData } = useQuery({
    queryKey: ['cms-home'],
    queryFn: () => apiFetch<{ banners: Banner[]; settings?: Record<string, string> }>('/api/cms'),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['home-reviews'],
    queryFn: () => apiFetch<{ reviews: Review[] }>('/api/reviews'),
  });

  useEffect(() => {
    const s = cmsData?.settings;
    if (!s) return;

    const title = isAr
      ? s.home_seo_title_ar || s.home_seo_title_en
      : s.home_seo_title_en || s.home_seo_title_ar;
    const desc = isAr
      ? s.home_seo_description_ar || s.home_seo_description_en
      : s.home_seo_description_en || s.home_seo_description_ar;
    const keywords = isAr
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
  }, [cmsData?.settings, isAr]);

  const categories = catData?.categories || [];
  const products = prodData?.products || [];
  const banners = cmsData?.banners || [];
  const verifiedReviews = (reviewsData?.reviews || []).slice(0, 3);

  const heroBanner = banners.find((b) => b.placement === 'HERO' && b.isActive);
  const promoBanner = banners.find((b) => b.placement === 'PROMO_MID' && b.isActive);
  const igBanners = banners.filter((b) => b.placement === 'INSTAGRAM' && b.isActive);

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 8);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const specialOffers = products.filter((p) => p.salePrice !== null).slice(0, 4);

  const heroSlides = [
    {
      titleEn: heroBanner?.titleEn || 'Transform Your Bedroom Into a Sanctuary',
      titleAr: heroBanner?.titleAr || 'حوّل غرفة نومك إلى ملاذٍ من الراحة والفخامة',
      subtitleEn:
        heroBanner?.subtitleEn ||
        'Discover thoughtfully selected bedding and linens designed to bring comfort, elegance, and beauty into your everyday life.',
      subtitleAr:
        heroBanner?.subtitleAr ||
        'اكتشف مفروشات وبياضات مختارة بعناية لتمنح منزلك نعومة فائقة وأناقة تدوم كل يوم.',
      image: heroBanner?.imageUrl || '/uploads/banners/hero-slide-1.jpg',
      product: products[0] || null,
    },
    {
      titleEn: 'Softness Woven for Restful Nights',
      titleAr: 'نعومة منسوجة لليالٍ هادئة ومريحة',
      subtitleEn:
        'Layered quilts, breathable cotton percale, and tactile textures crafted for refined Egyptian homes.',
      subtitleAr:
        'ألحفة متعددة الطبقات وقطن مصري فاخر بتفاصيل هادئة تمنحك نومًا هانئًا.',
      image: '/uploads/banners/hero-slide-2.jpg',
      product: products[1] || null,
    },
    {
      titleEn: 'Elevated Hotel-Grade Linens & Bath',
      titleAr: 'بياضات ومناشف فندقية بمعايير راقية',
      subtitleEn:
        'Crisp sheets, plush bathrobes, and timeless tones curated for effortless daily luxury.',
      subtitleAr:
        'ملايات قطنية ناعمة وأرواب استحمام فاخرة بألوان هادئة تناسب ذوقك.',
      image: '/uploads/banners/hero-slide-3.jpg',
      product: products[2] || null,
    },
  ];

  const activeSlide = heroSlides[heroIdx % heroSlides.length];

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

  const curatedProducts =
    curatedTab === 'bestsellers'
      ? bestSellers.length > 0
        ? bestSellers
        : products.slice(0, 4)
      : newArrivals.length > 0
        ? newArrivals
        : products.slice(0, 4);

  return (
    <div className="bg-[#F8F6F1] text-[#292929]">
      {/* 1. CINEMATIC EDITORIAL HERO */}
      <section className="relative bg-[#101D46] text-white overflow-hidden">
        <div className="relative min-h-[540px] sm:min-h-[600px] lg:min-h-[680px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.img
              key={activeSlide.image}
              src={activeSlide.image}
              alt={isAr ? activeSlide.titleAr : activeSlide.titleEn}
              initial={{ opacity: 0.45, scale: 1.04 }}
              animate={{ opacity: 0.88, scale: 1 }}
              exit={{ opacity: 0.45 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>

          {/* Editorial Scrim */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#101D46]/88 via-[#101D46]/55 to-[#101D46]/15 rtl:bg-gradient-to-l" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101D46]/70 via-transparent to-transparent" />

          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
            <div className="max-w-2xl space-y-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#D9A12E]"
              >
                <span className="w-6 h-px bg-[#D9A12E]" />
                <span>{isAr ? 'هوم ستيشن — للمفروشات والبياضات' : 'Home Station — Bedding & Linens'}</span>
              </motion.p>

              <motion.h1
                key={`title-${heroIdx}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.1] tracking-tight text-white"
              >
                {isAr ? activeSlide.titleAr : activeSlide.titleEn}
              </motion.h1>

              <motion.p
                key={`sub-${heroIdx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-sm sm:text-base lg:text-lg text-white/85 max-w-xl leading-relaxed font-light"
              >
                {isAr ? activeSlide.subtitleAr : activeSlide.subtitleEn}
              </motion.p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#D9A12E] hover:bg-[#E8B857] text-[#101D46] font-bold text-sm tracking-wide transition-all shadow-lg"
                >
                  <span>{isAr ? 'استكشف المجموعة' : 'Explore Collection'}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/35 text-white font-semibold text-sm tracking-wide transition-all"
                >
                  <span>{isAr ? 'اكتشف هوم ستيشن' : 'Discover Home Station'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Editorial Slide Controls */}
          <div className="absolute bottom-5 inset-x-0 z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              {activeSlide.product ? (
                <Link
                  to={`/product/${activeSlide.product.slug}`}
                  className="hidden sm:inline-flex items-center gap-3 px-4 py-2 rounded-lg bg-[#101D46]/75 backdrop-blur-md border border-white/15 hover:border-[#D9A12E]/60 transition-colors"
                >
                  <span className="text-[11px] uppercase tracking-widest text-[#D9A12E] font-semibold">
                    {isAr ? 'مميز' : 'Featured'}
                  </span>
                  <span className="w-px h-3.5 bg-white/20" />
                  <span className="text-xs font-medium text-white truncate max-w-[200px]">
                    {getLocalizedText(activeSlide.product.translations, locale, 'name')}
                  </span>
                  <span className="text-xs font-bold text-[#D9A12E]">
                    {Number(activeSlide.product.salePrice ?? activeSlide.product.regularPrice).toLocaleString()}{' '}
                    {t.currency}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-3 ms-auto">
                <div className="flex items-center gap-1.5">
                  {heroSlides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === heroIdx % heroSlides.length
                          ? 'w-7 bg-[#D9A12E]'
                          : 'w-2.5 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)}
                    aria-label="Previous slide"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((i) => (i + 1) % heroSlides.length)}
                    aria-label="Next slide"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Database connection notice (preserved if API fails) */}
      {productsError && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            {isAr
              ? 'قاعدة البيانات غير متصلة حالياً. يرجى ضبط DATABASE_URL وتشغيل السيرفر.'
              : 'Database not connected yet. Ensure DATABASE_URL is configured and the API server is running.'}
          </div>
        </section>
      )}

      {/* 2. SHOP BY CATEGORY — Editorial Collection Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E] mb-2">
              {isAr ? 'مجموعاتنا' : 'Curated Collections'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101D46]">
              {t.home.shopByCategory}
            </h2>
          </div>
          <Link
            to="/categories"
            className="text-sm font-semibold text-[#101D46] hover:text-[#D9A12E] inline-flex items-center gap-2 transition-colors border-b border-[#101D46]/30 hover:border-[#D9A12E] pb-1 w-fit"
          >
            <span>{isAr ? 'عرض جميع الأقسام' : 'View All Categories'}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => {
            const name = getLocalizedText(cat.translations, locale, 'name');
            const count = cat._count?.products ?? 0;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group relative aspect-[4/5] rounded-xl overflow-hidden bg-[#E9E1D4] border border-[#C8B79E]/30 shadow-sm hover:shadow-xl transition-all duration-300"
              >
                <img
                  src={cat.imageUrl || '/uploads/banners/hero-slide-1.jpg'}
                  alt={name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#101D46]/90 via-[#101D46]/20 to-transparent" />
                <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9A12E]">
                    {count} {isAr ? 'منتجات' : 'Pieces'}
                  </span>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                      {name}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-white/80 group-hover:text-[#D9A12E] group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 transition-all shrink-0" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. FEATURED PRODUCTS */}
      <section className="bg-white border-y border-[#E9E1D4] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E] mb-2">
                {isAr ? 'اختياراتنا المميزة' : 'Signature Selection'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#101D46]">
                {t.home.featuredProducts}
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-[#101D46] hover:text-[#D9A12E] inline-flex items-center gap-2 transition-colors border-b border-[#101D46]/30 hover:border-[#D9A12E] pb-1 w-fit"
            >
              <span>{isAr ? 'عرض جميع المنتجات' : 'View All Products'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-[#F8F6F1] rounded-xl p-4 border border-[#E9E1D4] animate-pulse space-y-3"
                >
                  <div className="aspect-square bg-[#E9E1D4] rounded-lg" />
                  <div className="h-4 bg-[#E9E1D4] rounded w-3/4" />
                  <div className="h-4 bg-[#E9E1D4] rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {(featuredProducts.length >= 4 ? featuredProducts : products.slice(0, 8)).map(
                (product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                )
              )}
            </div>
          )}
        </div>
      </section>

      {/* 4. BRAND STORY — Editorial Split Layout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-8 aspect-[4/5] rounded-xl overflow-hidden bg-[#E9E1D4] shadow-md">
              <img
                src="/uploads/banners/hero-slide-2.jpg"
                alt="Home Station Luxury Bedding Craftsmanship"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-4 aspect-[3/4] rounded-xl overflow-hidden bg-[#E9E1D4] shadow-md border-4 border-white -ms-6 mb-6">
              <img
                src="/images/hero-bedroom.jpg"
                alt="Soft Textile Detail"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E]">
              {isAr ? 'قصتنا' : 'The Home Station Philosophy'}
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#101D46] leading-[1.15]">
              {isAr ? 'الراحة في كل تفصيلة' : 'Comfort Is in Every Detail'}
            </h2>
            <p className="text-base text-[#292929]/80 leading-relaxed">
              {isAr
                ? 'في هوم ستيشن، نؤمن بأن الشعور بالمنزل يبدأ من الراحة. نختار مفروشات وبياضات تجمع بين النعومة الفائقة والأناقة الهادئة لتضفي لمسة فخامة يومية على غرفتك.'
                : 'At Home Station, we believe the feeling of home begins with comfort. Explore bedding and linens selected to bring softness, elegance, and everyday luxury into your space.'}
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#101D46] hover:bg-[#091338] text-white font-semibold text-sm tracking-wide transition-colors"
              >
                <span>{isAr ? 'اكتشف قصتنا' : 'Discover Our Story'}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. LIFESTYLE / EDITORIAL STORYTELLING BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <Link
            to="/shop?category=quilt"
            className="md:col-span-7 group relative aspect-[16/10] md:aspect-auto md:min-h-[380px] rounded-xl overflow-hidden bg-[#101D46]"
          >
            <img
              src="/uploads/banners/homestation-hero-collection.jpg"
              alt="Quilts & Comforters"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101D46]/85 via-[#101D46]/25 to-transparent" />
            <div className="relative z-10 h-full p-7 sm:p-10 flex flex-col justify-end text-white">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D9A12E]">
                {isAr ? 'دفء وأناقة' : 'Layered Warmth'}
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1">
                {isAr ? 'ألحفة مصممة لنوم هادئ' : 'Quilts Designed for Calm Rest'}
              </h3>
            </div>
          </Link>

          <Link
            to="/shop?category=bed-sheet"
            className="md:col-span-5 group relative aspect-[16/10] md:aspect-auto md:min-h-[380px] rounded-xl overflow-hidden bg-[#101D46]"
          >
            <img
              src="/uploads/banners/hero-slide-3.jpg"
              alt="Crisp Cotton Sheets & Towels"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101D46]/85 via-[#101D46]/25 to-transparent" />
            <div className="relative z-10 h-full p-7 sm:p-10 flex flex-col justify-end text-white">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D9A12E]">
                {isAr ? 'بياضات يومية' : 'Everyday Essentials'}
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold mt-1">
                {isAr ? 'أطقم ملايات ومناشف ناعمة' : 'Crisp Sheets & Soft Linens'}
              </h3>
            </div>
          </Link>
        </div>
      </section>

      {/* 6. WHY CHOOSE HOME STATION — Minimalist Pillars */}
      <section className="bg-white border-y border-[#E9E1D4] py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Sparkles,
                title: isAr ? 'تشكيلات مختارة بعناية' : 'Carefully Selected Collections',
                desc: isAr
                  ? 'خامات مريحة وتصاميم هادئة تلائم كل غرفة نوم.'
                  : 'Curated fabrics and timeless tones chosen for everyday living.',
              },
              {
                icon: Award,
                title: isAr ? 'جودة وراحة تدوم' : 'Quality & Comfort',
                desc: isAr
                  ? 'اهتمام بالتفاصيل والخياطة لتجربة نوم مريحة.'
                  : 'Refined textures and durable finishes crafted for daily comfort.',
              },
              {
                icon: ShieldCheck,
                title: isAr ? 'تسوق آمن وواضح' : 'Secure Shopping',
                desc: isAr
                  ? 'دفع عند الاستلام أو تحويل بنكي بكل سهولة ووضوح.'
                  : 'Cash on delivery and transparent checkout across Egypt.',
              },
              {
                icon: Truck,
                title: isAr ? 'توصيل ودعم مستمر' : 'Delivery & Support',
                desc: isAr
                  ? 'شحن لجميع المحافظات مع خدمة عملاء متاحة لمساعدتك.'
                  : 'Reliable governorate shipping with responsive customer care.',
              },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#F8F6F1] border border-[#E9E1D4] text-[#101D46] flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5 stroke-[1.5]" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#101D46]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#292929]/70 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CURATED BEST SELLERS & NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E] mb-2">
              {isAr ? 'اكتشف المزيد' : 'Curated Edit'}
            </p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setCuratedTab('bestsellers')}
                className={`text-2xl sm:text-3xl font-bold pb-1 transition-colors border-b-2 ${
                  curatedTab === 'bestsellers'
                    ? 'text-[#101D46] border-[#D9A12E]'
                    : 'text-[#292929]/45 border-transparent hover:text-[#101D46]'
                }`}
              >
                {t.home.bestSellers}
              </button>
              <button
                type="button"
                onClick={() => setCuratedTab('new')}
                className={`text-2xl sm:text-3xl font-bold pb-1 transition-colors border-b-2 ${
                  curatedTab === 'new'
                    ? 'text-[#101D46] border-[#D9A12E]'
                    : 'text-[#292929]/45 border-transparent hover:text-[#101D46]'
                }`}
              >
                {t.home.newArrivals}
              </button>
            </div>
          </div>
          <Link
            to={curatedTab === 'bestsellers' ? '/shop?sort=popular' : '/shop?sort=newest'}
            className="text-sm font-semibold text-[#101D46] hover:text-[#D9A12E] inline-flex items-center gap-2 transition-colors"
          >
            <span>{t.home.viewAll}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {curatedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={setQuickViewProduct}
            />
          ))}
        </div>
      </section>

      {/* 8. SPECIAL OFFERS BANNER + REAL SALE ITEMS */}
      {(promoBanner || specialOffers.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20 space-y-10">
          <div className="rounded-xl bg-[#101D46] text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-lg">
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E]">
                {isAr ? 'عروض موسمية' : 'Seasonal Offers'}
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                {promoBanner
                  ? isAr
                    ? promoBanner.titleAr
                    : promoBanner.titleEn
                  : isAr
                    ? 'عروض خاصة على مختارات هوم ستيشن'
                    : 'Special Savings on Signature Bedding'}
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                {promoBanner
                  ? isAr
                    ? promoBanner.subtitleAr
                    : promoBanner.subtitleEn
                  : isAr
                    ? 'استمتع بأسعار مميزة على مجموعة مختارة من الألحفة والمخدات وأطقم السرير.'
                    : 'Explore real seasonal reductions across selected quilts, pillows, and cotton sheet sets.'}
              </p>
              <div className="pt-1">
                <Link
                  to={promoBanner?.ctaLink || '/shop?sale=true'}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#D9A12E] hover:bg-[#E8B857] text-[#101D46] font-bold text-sm transition-colors"
                >
                  <span>{isAr ? 'تسوق العروض' : 'Shop Offers'}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px] bg-[#E9E1D4]">
              <img
                src={promoBanner?.imageUrl || '/uploads/banners/homestation-summer-sale-25.jpg'}
                alt="Home Station Special Offers"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {specialOffers.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {specialOffers.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 9. VERIFIED CUSTOMER REVIEWS (Only shown when real approved reviews exist in DB) */}
      {verifiedReviews.length > 0 && (
        <section className="bg-white border-y border-[#E9E1D4] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E] mb-2">
                {isAr ? 'آراء عملائنا' : 'Verified Reviews'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#101D46]">
                {t.home.testimonialsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {verifiedReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-[#F8F6F1] rounded-xl p-6 border border-[#E9E1D4] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= rev.rating
                              ? 'fill-[#D9A12E] text-[#D9A12E]'
                              : 'text-[#C8B79E]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#292929]/85 leading-relaxed">"{rev.comment}"</p>
                  </div>
                  <div className="pt-2 border-t border-[#E9E1D4] flex items-center justify-between text-xs">
                    <span className="font-bold text-[#101D46]">{rev.authorName}</span>
                    {rev.product?.slug && (
                      <Link
                        to={`/product/${rev.product.slug}`}
                        className="text-[#D9A12E] hover:underline font-medium truncate max-w-[150px]"
                      >
                        {getLocalizedText(rev.product.translations, locale, 'name')}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 10. INSTAGRAM LOOKBOOK & NEWSLETTER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A12E] mb-1">
              {isAr ? 'تابعونا' : 'Community & Inspiration'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101D46] flex items-center gap-2.5">
              <Instagram className="w-6 h-6 text-[#D9A12E]" />
              <span>{t.home.instagramTitle}</span>
            </h2>
          </div>
          <a
            href="https://www.instagram.com/home.station23"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-[#101D46] hover:text-[#D9A12E] transition-colors"
          >
            @home.station23 →
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
          {(igBanners.length > 0
            ? igBanners
            : [
                {
                  id: 1,
                  imageUrl: '/images/hero-bedroom.jpg',
                  titleEn: 'Bedroom Sanctuary',
                  ctaLink: 'https://www.instagram.com/home.station23',
                },
                {
                  id: 2,
                  imageUrl: '/uploads/banners/hero-slide-1.jpg',
                  titleEn: 'Cotton Percale',
                  ctaLink: 'https://www.instagram.com/home.station23',
                },
                {
                  id: 3,
                  imageUrl: '/uploads/banners/hero-slide-2.jpg',
                  titleEn: 'Layered Bedding',
                  ctaLink: 'https://www.instagram.com/home.station23',
                },
                {
                  id: 4,
                  imageUrl: '/uploads/banners/hero-slide-3.jpg',
                  titleEn: 'Bath & Linens',
                  ctaLink: 'https://www.instagram.com/home.station23',
                },
              ]
          ).map((ig) => (
            <a
              key={ig.id}
              href={ig.ctaLink || 'https://www.instagram.com/home.station23'}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-square rounded-xl overflow-hidden bg-[#E9E1D4]"
            >
              <img
                src={ig.imageUrl}
                alt={ig.titleEn}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-[#101D46]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Instagram className="w-7 h-7 text-white" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="bg-[#E9E1D4] rounded-xl p-8 sm:p-14 text-center border border-[#C8B79E]/40 space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#101D46]/70">
            {isAr ? 'النشرة البريدية' : 'Stay Inspired'}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#101D46]">
            {isAr ? 'المزيد من الراحة، يصلك أولاً بأول.' : 'A Little More Comfort, Delivered.'}
          </h2>
          <p className="text-sm sm:text-base text-[#292929]/75 max-w-lg mx-auto">
            {isAr
              ? 'اشترك لتصلك أحدث المجموعات والعروض الخاصة وأفكار لتنسيق غرفة نوم أكثر جمالاً.'
              : 'Stay inspired with new collections, special offers, and ideas for a more beautiful home.'}
          </p>
          <form
            onSubmit={handleNewsletter}
            className="max-w-md mx-auto flex flex-col sm:flex-row gap-3 pt-1"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder={t.home.newsletterPlaceholder}
              className="flex-1 px-4 py-3 rounded-lg bg-white border border-[#C8B79E] text-sm focus:outline-none focus:border-[#101D46]"
            />
            <button
              type="submit"
              disabled={submittingNewsletter}
              className="px-7 py-3 rounded-lg bg-[#101D46] hover:bg-[#091338] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {submittingNewsletter ? (isAr ? 'جاري الاشتراك...' : 'Subscribing...') : t.home.subscribe}
            </button>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
