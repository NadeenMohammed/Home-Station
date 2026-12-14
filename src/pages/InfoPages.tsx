import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function AboutPage() {
  const { locale } = useLanguage();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#D99B26]">
          {locale === 'ar' ? 'عن هوم ستيشن' : 'ABOUT HOME STATION'}
        </p>
        <h1 className="text-3xl font-extrabold text-[#0D1B4C]">
          {locale === 'ar'
            ? 'غرفة نوم أكثر ترحيباً تبدأ من التفاصيل.'
            : 'A More Welcoming Bedroom Starts with the Details.'}
        </h1>
      </div>

      <div className="bg-white rounded-3xl p-8 border border-[#C8B79E]/35 shadow-sm space-y-6 text-sm sm:text-base leading-relaxed text-[#282522]/85">
        <p>
          {locale === 'ar'
            ? 'تقوم هوم ستيشن على فكرة بسيطة: القطع التي نختارها لمنازلنا يجب أن تجعل مساحاتنا اليومية أكثر راحة وتناسقاً وخصوصية.'
            : 'Home Station is built around a simple idea: the pieces we bring into our homes should help make everyday spaces feel more comfortable, considered and personal.'}
        </p>
        <p>
          {locale === 'ar'
            ? 'تركز مجموعتنا على مفروشات السرير والمنسوجات المنزلية الأساسية، وتُقدّم برؤية تهتم بغرفة النوم كمساحة متكاملة، بدءاً من تنسيق الملايات وحتى اللمسة الأخيرة على السرير.'
            : 'Our collection focuses on bedding and home-textile essentials, presented with an eye for the bedroom as a complete space. From coordinated bedding looks to the finishing layer on a made bed, we make it easier to explore products that help bring your room together.'}
        </p>

        <div className="pt-2 space-y-3 border-t border-[#EEE6D9]">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'نهجنا' : 'Our Approach'}
          </h2>
          <p>
            <strong>{locale === 'ar' ? 'الراحة في كل يوم:' : 'Comfort in the everyday.'}</strong>{' '}
            {locale === 'ar'
              ? 'نؤمن بأن غرفة النوم يجب أن تمنحك الترحيب والهدوء في نهاية يوم طويل وبداية يوم جديد.'
              : 'We believe the bedroom should feel inviting at the end of a long day and welcoming at the start of a new one.'}
          </p>
          <p>
            <strong>{locale === 'ar' ? 'أناقة قريبة وميسّرة:' : 'Style made approachable.'}</strong>{' '}
            {locale === 'ar'
              ? 'نقدم المنتجات من خلال مجموعات واضحة وإلهام بصري يساعدك على استكشاف الإطلالات المناسبة لمساحتك.'
              : 'We present products through clear collections and visual inspiration, helping customers explore different looks for their spaces.'}
          </p>
          <p>
            <strong>{locale === 'ar' ? 'معلومات واضحة:' : 'Clear product information.'}</strong>{' '}
            {locale === 'ar'
              ? 'نحرص على أن تتضمن صفحة كل منتج المقاسات والخامات والقطع المشمولة وإرشادات العناية بدقة.'
              : 'We aim to make product details easy to understand, stating sizes, materials, included pieces, and care guidance accurately.'}
          </p>
        </div>

        <div className="pt-2 space-y-3 border-t border-[#EEE6D9]">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'وعدنا لك' : 'Our Promise'}
          </h2>
          <p>
            {locale === 'ar'
              ? 'نهدف لأن تكون تجربتك مع هوم ستيشن واضحة وسلسة—من اكتشاف المنتج وحتى الحصول على كل المعلومات التي تحتاجها قبل الطلب.'
              : 'We want your Home Station experience to feel straightforward—from discovering a product to getting the information you need before ordering.'}
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338]"
          >
            {locale === 'ar' ? 'استكشف المجموعة' : 'Explore the Collection'}
          </Link>
        </div>
      </div>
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
