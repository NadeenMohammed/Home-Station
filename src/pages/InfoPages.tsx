import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, MessageCircle, Play, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function AboutPage() {
  const { locale, t } = useLanguage();
  const [videoOpen, setVideoOpen] = useState(false);

  return (
    <div className="bg-[#F8F5EF]">
      {/* 1. Full-Width Page-Title Hero Banner */}
      <section className="relative h-[280px] sm:h-[330px] bg-[#0D1B4C] text-white overflow-hidden flex items-center">
        <img
          src="/images/hero-bedroom.jpg"
          alt="Home Station"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B4C]/95 via-[#0D1B4C]/70 to-[#0D1B4C]/40 rtl:bg-gradient-to-l" />
        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 space-y-2">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            {locale === 'ar' ? 'من نحن' : 'About Us'}
          </h1>
          <nav className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center gap-2">
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">{locale === 'ar' ? 'من نحن' : 'ABOUT US'}</span>
          </nav>
        </div>
      </section>

      {/* 2. Asymmetric Split: 2/3 Staggered Masonry Photo Grid + 1/3 Vertically Centered Story */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Staggered 2-Column Photo Collage (2/3 width on desktop, second on mobile) */}
          <div className="lg:col-span-8 order-2 lg:order-1 grid grid-cols-2 gap-4 sm:gap-5 items-start">
            {/* Sub-column 1 */}
            <div className="space-y-4 sm:space-y-5">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/images/products/bedsheet-set.jpg"
                  alt="Egyptian Cotton Bed Sheets"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/images/products/duvet-set.jpg"
                  alt="Quilt Cover Set"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>

            {/* Sub-column 2 (extra-tall portrait creates staggered offset) */}
            <div className="space-y-4 sm:space-y-5">
              <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/images/products/winter-comforter.jpg"
                  alt="Baffle-Box Quilt"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden bg-[#EEE6D9] shadow-md">
                <img
                  src="/images/products/towels-bathrobe.jpg"
                  alt="Fleeces and Bathrobes"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>

          {/* Vertically Centered Story Copy (1/3 width on desktop, first on mobile) */}
          <div className="lg:col-span-4 order-1 lg:order-2 space-y-5 text-sm sm:text-[15px] leading-relaxed text-[#282522]/85">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1B4C] leading-snug">
              {locale === 'ar'
                ? 'غرفة نوم أكثر ترحيباً تبدأ من التفاصيل.'
                : 'A More Welcoming Bedroom Starts with the Details.'}
            </h2>

            <p>
              <strong className="text-[#0D1B4C]">
                {locale === 'ar' ? 'الراحة في كل يوم:' : 'Comfort in the everyday.'}
              </strong>{' '}
              {locale === 'ar'
                ? 'تقوم هوم ستيشن على فكرة بسيطة: القطع التي نختارها لمنازلنا يجب أن تجعل مساحاتنا اليومية أكثر راحة وتناسقاً وخصوصية.'
                : 'Home Station is built around a simple idea: the pieces we bring into our homes should help make everyday spaces feel more comfortable, considered and personal.'}
            </p>

            <p>
              <strong className="text-[#0D1B4C]">
                {locale === 'ar' ? 'أناقة قريبة وميسّرة:' : 'Style made approachable.'}
              </strong>{' '}
              {locale === 'ar'
                ? 'تركز مجموعتنا على مفروشات السرير والمنسوجات المنزلية الأساسية، وتُقدّم برؤية تهتم بغرفة النوم كمساحة متكاملة.'
                : 'Our collection focuses on bedding and home-textile essentials, presented through clear collections and visual inspiration for a coordinated bedroom.'}
            </p>

            <p>
              <strong className="text-[#0D1B4C]">
                {locale === 'ar' ? 'معلومات واضحة:' : 'Clear product information.'}
              </strong>{' '}
              {locale === 'ar'
                ? 'نحرص على أن تتضمن صفحة كل منتج المقاسات والخامات والقطع المشمولة وإرشادات العناية بدقة لتسوق سلس وموثوق.'
                : 'Each product page clearly states its size, materials, included pieces and care guidance so your Home Station experience feels straightforward from start to finish.'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Pill-Shaped Media / Video Showcase Banner */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          className="group relative w-full h-52 sm:h-72 rounded-full overflow-hidden bg-[#0D1B4C] shadow-2xl border-2 border-[#C8B79E]/40 flex items-center justify-center cursor-pointer"
          aria-label="Play Home Station Showcase"
        >
          <img
            src="/images/hero-bedroom.jpg"
            alt="Home Station Collection Showcase"
            className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-[#0D1B4C]/45 group-hover:bg-[#0D1B4C]/35 transition-colors" />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-white/85 bg-white/10 backdrop-blur-md text-white group-hover:bg-[#D99B26] group-hover:border-[#D99B26] group-hover:text-[#0D1B4C] flex items-center justify-center transition-all shadow-lg">
              <Play className="w-7 h-7 fill-current ms-0.5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-white/90">
              {locale === 'ar' ? 'اجعل كل ليلة تشعرك وكأنك في بيتك' : 'Make Every Night Feel Like Home'}
            </span>
          </div>
        </button>
      </section>

      {/* Showcase Modal */}
      {videoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative bg-[#0D1B4C] text-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#D99B26]/40">
            <button
              type="button"
              onClick={() => setVideoOpen(false)}
              className="absolute top-4 end-4 z-10 w-9 h-9 rounded-full bg-white/15 hover:bg-[#D99B26] hover:text-[#0D1B4C] flex items-center justify-center"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src="/images/hero-bedroom.jpg"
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
  const { locale } = useLanguage();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#D99B26]">
          {locale === 'ar' ? 'نحن هنا لمساعدتك' : "WE'RE HERE TO HELP"}
        </p>
        <h1 className="text-3xl font-extrabold text-[#0D1B4C]">
          {locale === 'ar'
            ? 'لنجعل تجربتك مع هوم ستيشن أسهل.'
            : "Let's Make Your Home Station Experience Easier."}
        </h1>
        <p className="text-sm text-[#282522]/75">
          {locale === 'ar'
            ? 'هل لديك سؤال حول منتج أو مقاس أو طلب أو توصيل؟ تواصل معنا وسيساعدك فريق هوم ستيشن بكل المعلومات التي تحتاجها.'
            : 'Have a question about a product, size, order or delivery? Reach out and the Home Station team will help you with the information you need.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-2">
          <Phone className="w-6 h-6 text-[#D99B26]" />
          <h3 className="font-bold text-[#0D1B4C]">{locale === 'ar' ? 'الهاتف والواتساب' : 'Phone & WhatsApp'}</h3>
          <p className="text-sm font-semibold" dir="ltr">01098336319</p>
          <a
            href="https://wa.me/201098336319"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline pt-1"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{locale === 'ar' ? 'مراسلة واتساب' : 'Message on WhatsApp'}</span>
          </a>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-2">
          <Mail className="w-6 h-6 text-[#D99B26]" />
          <h3 className="font-bold text-[#0D1B4C]">{locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}</h3>
          <p className="text-sm font-semibold">homestation158@gmail.com</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-2">
          <MapPin className="w-6 h-6 text-[#D99B26]" />
          <h3 className="font-bold text-[#0D1B4C]">{locale === 'ar' ? 'نطاق التوصيل' : 'Delivery Coverage'}</h3>
          <p className="text-sm text-neutral-600">
            {locale === 'ar' ? 'توصيل لجميع محافظات مصر' : 'Nationwide delivery across Egypt'}
          </p>
        </div>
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
