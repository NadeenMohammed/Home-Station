import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function AboutPage() {
  const { locale } = useLanguage();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="text-3xl font-extrabold text-[#0D1B4C]">
        {locale === 'ar' ? 'من نحن — هوم ستيشن' : 'About Home Station'}
      </h1>
      <div className="bg-white rounded-3xl p-8 border border-[#C8B79E]/35 shadow-sm space-y-4 text-sm sm:text-base leading-relaxed text-[#282522]/85">
        <p>
          {locale === 'ar'
            ? 'هوم ستيشن (Home Station) هي علامة تجارية مصرية متخصصة في تقديم أرقى مفروشات السرير والبياضات الفندقية المصنوعة من القطن المصري طويل التيلة.'
            : 'Home Station is an Egyptian home furnishings & bedding brand dedicated to bringing five-star hotel comfort into every bedroom with 100% long-staple Egyptian cotton.'}
        </p>
        <p>
          {locale === 'ar'
            ? 'نحرص في كل منتج على اختيار أفضل الخامات الطبيعية والتفاصيل الدقيقة في الخياطة والتغليف لتستمتع بنوم هادئ ومريح كل ليلة.'
            : 'From 400-thread-count sateen sheet sets to tailored duvet covers, ergonomic memory foam pillows, and plush waffle bathrobes, every piece is crafted for lasting warmth, durability, and elegance.'}
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { locale } = useLanguage();
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold text-[#0D1B4C]">
        {locale === 'ar' ? 'تواصل معنا' : 'Contact Home Station'}
      </h1>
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
