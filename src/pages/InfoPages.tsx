import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { apiFetch } from '../services/api';
import { useToast } from '../contexts/ToastContext';

export function AboutPage() {
  const { locale, t } = useLanguage();
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    document.title =
      locale === 'ar'
        ? 'من نحن | هوم ستيشن للمفروشات والمنسوجات المنزلية'
        : 'About Us | Home Station — Bedding & Home Textiles';
  }, [locale]);

  const whyChooseUs = [
    {
      icon: Award,
      titleEn: 'Carefully Selected Materials',
      titleAr: 'خامات مختارة بعناية',
      descEn:
        'Breathable cotton weaves, soft microfiber, and durable stitching designed for everyday comfort in Egyptian homes.',
      descAr:
        'أنسجة قطنية تسمح بالتهوية ومايكروفايبر ناعم وخياطة متينة مصممة لراحة يومية تدوم في كل بيت مصري.',
    },
    {
      icon: HeartHandshake,
      titleEn: 'Customer-First Support',
      titleAr: 'دعم يضع العميل أولاً',
      descEn:
        'Direct guidance via WhatsApp, phone, and email to help you choose the right size, fabric, and bedding set.',
      descAr:
        'تواصل مباشر عبر واتساب والهاتف والبريد الإلكتروني لمساعدتك في اختيار المقاس والخامة والطقم المناسب.',
    },
    {
      icon: Truck,
      titleEn: 'Reliable Delivery Across Egypt',
      titleAr: 'توصيل موثوق لجميع المحافظات',
      descEn:
        'Clear shipping rates by governorate, careful packaging, and order tracking from confirmation to doorstep.',
      descAr:
        'أسعار شحن واضحة حسب المحافظة، تغليف آمن، وإمكانية تتبع طلبك خطوة بخطوة حتى باب المنزل.',
    },
    {
      icon: ShieldCheck,
      titleEn: 'Transparent Product Details',
      titleAr: 'تفاصيل ومواصفات واضحة',
      descEn:
        'Every product lists exact dimensions, included pieces, fabric specs, and care instructions with no guesswork.',
      descAr:
        'كل منتج يوضح المقاسات الدقيقة وعدد القطع والمواصفات وإرشادات العناية بشفافية تامة.',
    },
  ];

  const values = [
    {
      titleEn: 'Quality',
      titleAr: 'الجودة',
      descEn: 'Consistent fabric standards and finishing you can feel every night.',
      descAr: 'معايير ثابتة في جودة النسيج والتقفيل تشعر بها كل ليلة.',
    },
    {
      titleEn: 'Trust',
      titleAr: 'الثقة',
      descEn: 'Honest pricing in EGP, clear policies, and responsive after-sales care.',
      descAr: 'أسعار واضحة بالجنيه المصري وسياسات شفافة وخدمة ما بعد البيع.',
    },
    {
      titleEn: 'Comfort',
      titleAr: 'الراحة',
      descEn: 'Thoughtful textures and calming palettes that turn bedrooms into a retreat.',
      descAr: 'خامات مريحة وألوان هادئة تحول غرفة نومك إلى مساحة للسكينة.',
    },
    {
      titleEn: 'Customer Experience',
      titleAr: 'تجربة العميل',
      descEn: 'Simple browsing, bilingual support, and smooth checkout from start to finish.',
      descAr: 'تصفح سلس ودعم باللغتين العربية والإنجليزية وتجربة شراء مريحة.',
    },
  ];

  return (
    <div className="bg-[#F8F5EF]">
      {/* 1. Hero Section */}
      <section className="relative min-h-[340px] sm:min-h-[400px] bg-[#0D1B4C] text-white overflow-hidden flex items-center">
        <img
          src="/uploads/banners/hero-slide-1.jpg"
          alt="Home Station Luxury Bedding"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B4C]/95 via-[#0D1B4C]/75 to-[#0D1B4C]/35 rtl:bg-gradient-to-l" />
        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center gap-2"
          >
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">{locale === 'ar' ? 'من نحن' : 'ABOUT US'}</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-[1.15]">
            {locale === 'ar'
              ? 'هوم ستيشن — دفء البيت وأناقة غرفة النوم'
              : 'Crafted for Calm Nights & Welcoming Homes'}
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
            {locale === 'ar'
              ? 'وجهتك المتخصصة في مفروشات السرير والمنسوجات المنزلية في مصر، بتصاميم تجمع بين الراحة اليومية والمظهر العصري الأنيق.'
              : 'Home Station is your dedicated destination in Egypt for thoughtfully curated bedding, quilts, pillows, and home textiles designed for everyday comfort.'}
          </p>
        </div>
      </section>

      {/* 2. Our Story & Staggered Brand Photography */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1 grid grid-cols-2 gap-4 sm:gap-5 items-start">
            <div className="space-y-4 sm:space-y-5">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/uploads/products/aurelia-percale-sheet-set.webp"
                  alt="Organic Percale Bed Sheets"
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/uploads/products/solis-piped-quilt-cover-set.webp"
                  alt="Quilt Cover Set"
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
            <div className="space-y-4 sm:space-y-5 pt-6">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/uploads/products/meridian-diamond-cotton-quilt.webp"
                  alt="Diamond Cotton Quilt"
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/uploads/products/haven-fleece-bathrobe-bundle.webp"
                  alt="Bathrobes & Fleece Throws"
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-5 text-sm sm:text-[15px] leading-relaxed text-[#282522]/85">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26]">
              <Sparkles className="w-3.5 h-3.5" />
              {locale === 'ar' ? 'قصتنا ورؤيتنا' : 'OUR STORY & VISION'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C] leading-snug">
              {locale === 'ar'
                ? 'غرفة نوم أكثر ترحيباً تبدأ من التفاصيل.'
                : 'A More Welcoming Bedroom Starts with the Details.'}
            </h2>
            <p>
              {locale === 'ar'
                ? 'بدأت هوم ستيشن من فكرة بسيطة: أن القطع التي نختارها لمنازلنا يجب أن تجعل مساحاتنا اليومية أكثر راحة وتناسقاً ودفئاً.'
                : 'Home Station started with a clear vision: the textiles we bring into our bedrooms should make everyday living calmer, softer, and more cohesive.'}
            </p>
            <p>
              {locale === 'ar'
                ? 'نركز على توفير مجموعة متكاملة من أطقم الملايات، أغطية اللحاف، الألحفة الشتوية والصيفية، المخدات الطبية، والمراتب، وأرواب الحمام والفوط القطنية بتفاصيل دقيقة تناسب الذوق العصري.'
                : 'Our catalog brings together essential bedding and bath linens—sheet sets, quilt covers, seasonal quilts, ergonomic pillows, mattresses, and bathrobes—with clear specifications and honest pricing.'}
            </p>
            <div className="p-4 rounded-2xl bg-white border border-[#C8B79E]/40 space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                {locale === 'ar' ? 'مهمتنا' : 'Our Mission'}
              </p>
              <p className="text-xs sm:text-sm text-neutral-600">
                {locale === 'ar'
                  ? 'تسهيل اختيار مفروشات المنزل عبر تجربة تسوق موثوقة باللغتين العربية والإنجليزية، مع توصيل سريع لجميع المحافظات.'
                  : 'Make furnishing a comfortable bedroom effortless through transparent product information, bilingual shopping, and dependable delivery across Egypt.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Why Choose Us */}
      <section className="bg-[#EEE6D9]/65 border-y border-[#C8B79E]/35 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26]">
              {locale === 'ar' ? 'لماذا هوم ستيشن' : 'WHY CHOOSE US'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
              {locale === 'ar' ? 'معايير نلتزم بها في كل طلب' : 'Standards We Stand Behind'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {whyChooseUs.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm hover:shadow-md transition-shadow space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#0D1B4C] text-[#D99B26] flex items-center justify-center">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#0D1B4C]">
                  {locale === 'ar' ? item.titleAr : item.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {locale === 'ar' ? item.descAr : item.descEn}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Our Values */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26]">
            {locale === 'ar' ? 'قيمنا' : 'OUR VALUES'}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'ما يميز تجربة هوم ستيشن' : 'What Guides Every Collection'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map((val, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white p-6 border border-[#C8B79E]/35 shadow-xs space-y-2"
            >
              <span className="text-xs font-extrabold text-[#D99B26]">0{i + 1}</span>
              <h3 className="text-lg font-extrabold text-[#0D1B4C]">
                {locale === 'ar' ? val.titleAr : val.titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {locale === 'ar' ? val.descAr : val.descEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Brand Experience Showcase */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          className="group relative w-full h-52 sm:h-72 rounded-3xl overflow-hidden bg-[#0D1B4C] shadow-2xl border-2 border-[#C8B79E]/40 flex items-center justify-center cursor-pointer"
          aria-label="Play Home Station Showcase"
        >
          <img
            src="/uploads/banners/hero-slide-2.jpg"
            alt="Home Station Collection Showcase"
            className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-[#0D1B4C]/45 group-hover:bg-[#0D1B4C]/35 transition-colors" />
          <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-white/85 bg-white/10 backdrop-blur-md text-white group-hover:bg-[#D99B26] group-hover:border-[#D99B26] group-hover:text-[#0D1B4C] flex items-center justify-center transition-all shadow-lg">
              <Play className="w-7 h-7 fill-current ms-0.5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-white/95">
              {locale === 'ar' ? 'اجعل كل ليلة تشعرك وكأنك في بيتك' : 'Make Every Night Feel Like Home'}
            </span>
          </div>
        </button>
      </section>

      {/* 6. Call to Action */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-[#0D1B4C] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-[#D99B26]/30">
          <div className="space-y-2 text-center md:text-start">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              {locale === 'ar' ? 'جاهز لتجديد غرفة نومك؟' : 'Ready to Refresh Your Bedroom?'}
            </h2>
            <p className="text-sm text-white/80 max-w-xl">
              {locale === 'ar'
                ? 'تصفح تشكيلتنا الكاملة من الملايات والألحفة والمخدات والمراتب مع توصيل لجميع أنحاء مصر.'
                : 'Explore our full collection of bed sheets, quilts, pillows, mattresses, and bath linens.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#D99B26] hover:bg-[#E8B857] text-[#0D1B4C] font-bold text-sm transition-colors"
            >
              <span>{locale === 'ar' ? 'تسوق الآن' : 'Explore the Collection'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3.5 rounded-full border border-white/30 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
            >
              {t.nav.contact}
            </Link>
          </div>
        </div>
      </section>

      {/* Showcase Modal */}
      {videoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative bg-[#0D1B4C] text-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#D99B26]/40">
            <button
              type="button"
              onClick={() => setVideoOpen(false)}
              className="absolute top-4 end-4 z-10 w-9 h-9 rounded-full bg-white/15 hover:bg-[#D99B26] hover:text-[#0D1B4C] flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src="/uploads/banners/hero-slide-1.jpg"
              alt="Home Station"
              className="w-full h-64 sm:h-80 object-cover"
            />
            <div className="p-6 sm:p-8 space-y-3 text-center">
              <h3 className="text-xl font-extrabold text-[#D99B26]">
                Home Station — For Bedding and Linens
              </h3>
              <p className="text-sm text-white/85">
                {locale === 'ar'
                  ? 'اكتشف مجموعتنا الكاملة من الملايات القطنية وأغطية اللحاف والألحفة والمخدات.'
                  : 'Explore our curated collection of bedding sets, quilt covers, quilts, pillows, and bath linens.'}
              </p>
              <div className="pt-2">
                <Link
                  to="/shop"
                  onClick={() => setVideoOpen(false)}
                  className="inline-block px-7 py-3 rounded-full bg-[#D99B26] text-[#0D1B4C] font-bold text-sm hover:bg-[#E8B857]"
                >
                  {locale === 'ar' ? 'تسوق المجموعة' : 'Explore the Collection'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ContactPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    document.title =
      locale === 'ar'
        ? 'تواصل معنا | هوم ستيشن للمفروشات والمنسوجات المنزلية'
        : 'Contact Us | Home Station — Bedding & Home Textiles';
  }, [locale]);

  const faqs = [
    {
      qEn: 'How long does delivery take across Egypt?',
      qAr: 'كم تستغرق مدة التوصيل داخل مصر؟',
      aEn: 'Orders are processed within 24 hours. Delivery typically takes 1–3 business days in Cairo & Giza and 2–5 business days across other governorates.',
      aAr: 'يتم تجهيز الطلبات خلال 24 ساعة. يستغرق التوصيل عادة من 1 إلى 3 أيام عمل في القاهرة والجيزة، ومن 2 إلى 5 أيام عمل لباقي المحافظات.',
    },
    {
      qEn: 'What payment methods are available?',
      qAr: 'ما هي طرق الدفع المتاحة؟',
      aEn: 'We currently support Cash on Delivery (COD) and Bank Transfer.',
      aAr: 'نوفر حالياً الدفع عند الاستلام والتحويل البنكي.',
    },
    {
      qEn: 'Can I exchange or return a product?',
      qAr: 'هل يمكنني استبدال أو استرجاع المنتج؟',
      aEn: 'Yes, unused items in their original packaging can be exchanged or returned within 14 days of delivery. Reach us on WhatsApp at 01098336319.',
      aAr: 'نعم، يمكنك استبدال أو استرجاع المنتجات غير المستخدمة بتغليفها الأصلي خلال 14 يوماً من الاستلام عبر واتساب 01098336319.',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim()) {
      // Spam bot silently ignored
      setSentSuccess(true);
      return;
    }
    if (fullName.trim().length < 2 || !email.includes('@') || subject.trim().length < 2 || message.trim().length < 5) {
      showToast(
        locale === 'ar'
          ? 'يرجى إدخال جميع الحقول المطلوبة بشكل صحيح.'
          : 'Please complete all required fields with valid details.',
        'error'
      );
      return;
    }
    if (!agreed) {
      showToast(
        locale === 'ar'
          ? 'يرجى الموافقة على سياسة الخصوصية أولاً.'
          : 'Please confirm you have read the Privacy Policy.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    setSentSuccess(false);
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, phone, orderNumber, subject, message }),
      });
      setSentSuccess(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setOrderNumber('');
      setSubject('');
      setMessage('');
      setAgreed(false);
      showToast(
        locale === 'ar'
          ? 'تم استلام رسالتك بنجاح وسيتواصل معك فريقنا قريباً.'
          : 'Thank you for contacting Home Station. Your message has been received.',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "We couldn't send your message right now. Please try again.",
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F5EF]">
      {/* 1. Hero Section */}
      <section className="relative bg-[#0D1B4C] text-white overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-3">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center gap-2"
          >
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">{locale === 'ar' ? 'تواصل معنا' : 'CONTACT US'}</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
            {locale === 'ar'
              ? 'لنجعل تجربتك مع هوم ستيشن أسهل.'
              : "We're Here to Help with Every Detail."}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            {locale === 'ar'
              ? 'هل لديك سؤال حول منتج أو مقاس أو طلب أو توصيل؟ أرسل لنا رسالة أو تواصل معنا مباشرة عبر واتساب.'
              : 'Have a question about sizing, fabric, orders, or delivery? Reach out to the Home Station team via form, phone, email, or WhatsApp.'}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        {/* 2. Contact Cards + Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Contact Info Cards */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center">
                  <Phone className="w-5 h-5 text-[#D99B26]" />
                </span>
                <div>
                  <h2 className="font-bold text-base text-[#0D1B4C]">
                    {locale === 'ar' ? 'الهاتف والواتساب' : 'Phone & WhatsApp'}
                  </h2>
                  <a href="tel:01098336319" className="text-sm font-semibold text-neutral-700 hover:text-[#0D1B4C]" dir="ltr">
                    01098336319
                  </a>
                </div>
              </div>
              <div className="pt-2">
                <a
                  href="https://wa.me/201098336319"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{locale === 'ar' ? 'مراسلة واتساب مباشرة' : 'Chat on WhatsApp'}</span>
                </a>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-[#D99B26]" />
              </span>
              <div>
                <h2 className="font-bold text-base text-[#0D1B4C]">
                  {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Support'}
                </h2>
                <a href="mailto:info@homestation-eg.com" className="text-sm font-semibold text-neutral-700 hover:text-[#0D1B4C] block">
                  info@homestation-eg.com
                </a>
                <a href="mailto:orders@homestation-eg.com" className="text-xs text-neutral-500 hover:text-[#0D1B4C] block">
                  {locale === 'ar' ? 'للطلبات: ' : 'Orders: '}orders@homestation-eg.com
                </a>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-[#D99B26]" />
              </span>
              <div>
                <h2 className="font-bold text-base text-[#0D1B4C]">
                  {locale === 'ar' ? 'ساعات العمل' : 'Customer Support Hours'}
                </h2>
                <p className="text-sm text-neutral-600">
                  {locale === 'ar' ? 'السبت – الخميس: 10 صباحاً – 8 مساءً' : 'Saturday – Thursday: 10:00 AM – 8:00 PM'}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-[#D99B26]" />
                </span>
                <div>
                  <h2 className="font-bold text-base text-[#0D1B4C]">
                    {locale === 'ar' ? 'نطاق التوصيل' : 'Delivery Coverage'}
                  </h2>
                  <p className="text-sm text-neutral-600">
                    {locale === 'ar' ? 'توصيل لجميع محافظات مصر' : 'Nationwide delivery across Egypt'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="https://www.facebook.com/homestat1on?rdid=uprXbXKtPeh29w5R"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338]"
                >
                  Facebook
                </a>
                <a
                  href="https://www.instagram.com/home.station23"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl border border-[#0D1B4C] text-[#0D1B4C] text-xs font-bold hover:bg-[#EEE6D9]"
                >
                  Instagram
                </a>
                <a
                  href="https://www.threads.com/@home.station23?xmt=AQG0C1aPNMJJPBT7MjMnMPEo11TdE6b8JKYCb6bI1BfHNWQ"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0D1B4C] text-[#0D1B4C] text-xs font-bold hover:bg-[#EEE6D9]"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32l-1.757-1.18c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
                  </svg>
                  <span>Threads</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-[#C8B79E]/35 shadow-sm space-y-5"
          >
            <div>
              <h2 className="text-2xl font-extrabold text-[#0D1B4C]">
                {locale === 'ar' ? 'أرسل لنا رسالة' : 'Send Us a Message'}
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                {locale === 'ar'
                  ? 'املأ النموذج أدناه وسيصلك رد فريقنا عبر البريد أو الهاتف.'
                  : 'Fill out the form below and our support team will respond promptly.'}
              </p>
            </div>

            {sentSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {locale === 'ar'
                    ? 'شكراً لتواصلك مع هوم ستيشن. تم استلام رسالتك بنجاح وسيتواصل معك فريقنا قريباً.'
                    : 'Thank you for contacting Home Station. Your message has been received and saved.'}
                </span>
              </div>
            )}

            {/* Honeypot anti-spam field */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1">
                  {locale === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Your full name'}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1">
                  {locale === 'ar' ? 'البريد الإلكتروني *' : 'Email Address *'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1">
                  {locale === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010xxxxxxxx"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1">
                  {locale === 'ar' ? 'رقم الطلب (اختياري)' : 'Order Number (Optional)'}
                </label>
                <input
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="HS-2026-..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
                />
              </div>
            </div>

            <div className="text-sm">
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {locale === 'ar' ? 'الموضوع *' : 'Subject *'}
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={locale === 'ar' ? 'كيف يمكننا مساعدتك؟' : 'How can we help?'}
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
              />
            </div>

            <div className="text-sm">
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {locale === 'ar' ? 'رسالتك *' : 'Message *'}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={locale === 'ar' ? 'اكتب تفاصيل استفسارك هنا...' : 'Write your message details...'}
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] focus:outline-none focus:border-[#0D1B4C]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-600 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="rounded accent-[#0D1B4C] w-4 h-4"
              />
              <span>
                {locale === 'ar' ? 'لقد قرأت ' : 'I have read the '}
                <Link to="/privacy-policy" className="text-[#0D1B4C] font-bold underline">
                  {locale === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4 text-[#D99B26]" />
              <span>
                {submitting
                  ? locale === 'ar'
                    ? 'جاري الإرسال...'
                    : 'Sending...'
                  : locale === 'ar'
                    ? 'إرسال الرسالة'
                    : 'SEND MESSAGE'}
              </span>
            </button>
          </form>
        </div>

        {/* 3. Frequently Asked Questions */}
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26]">FAQ</span>
            <h2 className="text-2xl font-extrabold text-[#0D1B4C]">
              {locale === 'ar' ? 'الأسئلة الشائعة' : 'Quick Answers'}
            </h2>
          </div>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-xs overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-start font-bold text-sm sm:text-base text-[#0D1B4C] cursor-pointer"
                  >
                    <span>{locale === 'ar' ? item.qAr : item.qEn}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-[#EEE6D9] pt-3">
                      {locale === 'ar' ? item.aAr : item.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export function PolicyPage({
  titleEn,
  titleAr,
  bodyEn,
  bodyAr,
}: {
  titleEn: string;
  titleAr: string;
  bodyEn: string[];
  bodyAr: string[];
}) {
  const { locale } = useLanguage();
  const paragraphs = locale === 'ar' ? bodyAr : bodyEn;
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-[#0D1B4C]">
        {locale === 'ar' ? titleAr : titleEn}
      </h1>
      <div className="bg-white rounded-3xl p-8 border border-[#C8B79E]/35 shadow-sm space-y-4 text-sm sm:text-base leading-relaxed text-[#282522]/85">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>
    </div>
  );
}
