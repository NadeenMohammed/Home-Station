import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface PolicySection {
  id: string;
  headingEn: string;
  headingAr: string;
  paragraphsEn: string[];
  paragraphsAr: string[];
  bulletsEn?: string[];
  bulletsAr?: string[];
}

interface PolicyConfig {
  slug: string;
  icon: React.ElementType;
  titleEn: string;
  titleAr: string;
  introEn: string;
  introAr: string;
  seoDescEn: string;
  sections: PolicySection[];
}

const POLICY_CARDS = [
  {
    to: '/shipping-policy',
    icon: Truck,
    titleEn: 'Shipping Policy',
    titleAr: 'سياسة الشحن والتوصيل',
    descEn: 'Delivery coverage, shipping fees by governorate, and order tracking.',
    descAr: 'نطاق التوصيل وأسعار الشحن حسب المحافظة وتتبع الطلبات.',
  },
  {
    to: '/return-policy',
    icon: RefreshCw,
    titleEn: 'Return & Refund Policy',
    titleAr: 'سياسة الاسترجاع والاسترداد',
    descEn: 'Return eligibility, damaged/incorrect items, and refund process.',
    descAr: 'شروط الاسترجاع والمنتجات التالفة وطريقة طلب الاسترداد.',
  },
  {
    to: '/privacy-policy',
    icon: Lock,
    titleEn: 'Privacy Policy',
    titleAr: 'سياسة الخصوصية',
    descEn: 'How we collect, protect, and use your order and contact details.',
    descAr: 'كيفية جمع وحماية واستخدام بيانات الطلبات والتواصل.',
  },
  {
    to: '/terms',
    icon: FileText,
    titleEn: 'Terms & Conditions',
    titleAr: 'الشروط والأحكام',
    descEn: 'Website usage, pricing in EGP, order confirmation, and policies.',
    descAr: 'استخدام الموقع والأسعار بالجنيه المصري وتأكيد الطلبات.',
  },
];

function PolicyPageTemplate({ config }: { config: PolicyConfig }) {
  const { locale, t } = useLanguage();

  useEffect(() => {
    document.title = `${locale === 'ar' ? config.titleAr : config.titleEn} | Home Station`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', config.seoDescEn);
  }, [config, locale]);

  const Icon = config.icon;

  return (
    <div className="bg-[#F8F5EF]">
      {/* Hero Header */}
      <section className="bg-[#0D1B4C] text-white border-b-4 border-[#D99B26]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center gap-2"
          >
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">
              {locale === 'ar' ? 'خدمة العملاء' : 'CUSTOMER CARE'}
            </span>
          </nav>

          <div className="flex items-center gap-3.5">
            <span className="w-12 h-12 rounded-2xl bg-white/10 border border-[#D99B26]/40 flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6 text-[#D99B26]" />
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              {locale === 'ar' ? config.titleAr : config.titleEn}
            </h1>
          </div>

          <p className="text-sm sm:text-base text-white/80 max-w-2xl leading-relaxed">
            {locale === 'ar' ? config.introAr : config.introEn}
          </p>
        </div>
      </section>

      {/* Customer Care Hub Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {POLICY_CARDS.map((card) => {
            const active = card.to === config.slug;
            const CardIcon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className={`rounded-2xl p-4 border transition-all flex items-start gap-3 shadow-sm ${
                  active
                    ? 'bg-[#0D1B4C] text-white border-[#D99B26]'
                    : 'bg-white text-[#282522] border-[#C8B79E]/40 hover:border-[#0D1B4C]'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#D99B26] text-[#0D1B4C]' : 'bg-[#EEE6D9] text-[#0D1B4C]'
                  }`}
                >
                  <CardIcon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">
                    {locale === 'ar' ? card.titleAr : card.titleEn}
                  </p>
                  <p className={`text-[11px] line-clamp-2 mt-0.5 ${active ? 'text-white/75' : 'text-neutral-500'}`}>
                    {locale === 'ar' ? card.descAr : card.descEn}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Content + Table of Contents */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Table of Contents */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white rounded-3xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
          <h2 className="font-extrabold text-sm uppercase tracking-wider text-[#0D1B4C]">
            {locale === 'ar' ? 'محتويات الصفحة' : 'On This Page'}
          </h2>
          <nav className="space-y-1.5">
            {config.sections.map((sec, idx) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-neutral-600 hover:text-[#0D1B4C] py-1.5 px-2.5 rounded-xl hover:bg-[#F8F5EF] transition-colors"
              >
                <span className="text-[11px] font-bold text-[#D99B26]">0{idx + 1}</span>
                <span>{locale === 'ar' ? sec.headingAr : sec.headingEn}</span>
              </a>
            ))}
          </nav>
          <div className="pt-3 border-t border-[#EEE6D9]">
            <Link
              to="/faq"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26]"
            >
              <HelpCircle className="w-4 h-4 text-[#D99B26]" />
              <span>{locale === 'ar' ? 'تصفح الأسئلة الشائعة ←' : 'Browse Frequently Asked Questions →'}</span>
            </Link>
          </div>
        </aside>

        {/* Policy Body */}
        <div className="lg:col-span-8 space-y-6">
          {config.sections.map((sec) => {
            const paras = locale === 'ar' ? sec.paragraphsAr : sec.paragraphsEn;
            const bullets = locale === 'ar' ? sec.bulletsAr : sec.bulletsEn;
            return (
              <article
                key={sec.id}
                id={sec.id}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-3 scroll-mt-24"
              >
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1B4C]">
                  {locale === 'ar' ? sec.headingAr : sec.headingEn}
                </h2>
                {paras.map((p, i) => (
                  <p key={i} className="text-sm sm:text-[15px] text-[#282522]/85 leading-relaxed">
                    {p}
                  </p>
                ))}
                {bullets && bullets.length > 0 && (
                  <ul className="space-y-2 pt-1 ps-5 list-disc text-sm text-[#282522]/85">
                    {bullets.map((b, i) => (
                      <li key={i} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}

          {/* Contact Support CTA */}
          <div className="rounded-3xl bg-[#0D1B4C] text-white p-7 sm:p-9 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-lg border border-[#D99B26]/30">
            <div className="space-y-1 text-center sm:text-start">
              <h3 className="text-xl font-extrabold">
                {locale === 'ar' ? 'هل تحتاج إلى مساعدة إضافية؟' : 'Still Have Questions?'}
              </h3>
              <p className="text-xs sm:text-sm text-white/80">
                {locale === 'ar'
                  ? 'تواصل مع فريق خدمة العملاء عبر البريد أو واتساب وسنساعدك فوراً.'
                  : 'Reach our support team via Contact Form, email, or WhatsApp for quick assistance.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#D99B26] hover:bg-[#E8B857] text-[#0D1B4C] font-bold text-xs sm:text-sm"
              >
                <span>{locale === 'ar' ? 'تواصل معنا' : 'Contact Support'}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
              <a
                href="https://wa.me/201098336319"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-white/30 hover:bg-white/10 text-white font-semibold text-xs sm:text-sm"
              >
                <MessageCircle className="w-4 h-4 text-[#D99B26]" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const SHIPPING_CONFIG: PolicyConfig = {
  slug: '/shipping-policy',
  icon: Truck,
  titleEn: 'Shipping Policy',
  titleAr: 'سياسة الشحن والتوصيل',
  introEn:
    'Learn how Home Station processes orders, calculates shipping fees by governorate across Egypt, and helps you track every delivery.',
  introAr:
    'تعرف على كيفية تجهيز الطلبات في هوم ستيشن، وحساب رسوم الشحن حسب المحافظة داخل مصر، وتتبع شحنتك.',
  seoDescEn: 'Home Station Shipping Policy — delivery areas across Egypt, governorate shipping rates, order processing, and tracking.',
  sections: [
    {
      id: 'overview',
      headingEn: 'Shipping & Delivery Overview',
      headingAr: 'نظرة عامة على الشحن والتوصيل',
      paragraphsEn: [
        'Home Station delivers bedding, quilts, pillows, mattresses, and bath linens directly to customers across Egypt. Every order is carefully packed and verified against stock availability before dispatch.',
      ],
      paragraphsAr: [
        'تقوم هوم ستيشن بتوصيل المفروشات والألحفة والمخدات والمراتب وأرواب الحمام للعملاء في جميع أنحاء مصر مع تغليف آمن ومراجعة دقيقة لكل طلب قبل الشحن.',
      ],
    },
    {
      id: 'areas',
      headingEn: 'Delivery Areas',
      headingAr: 'مناطق التوصيل',
      paragraphsEn: [
        'Delivery is available to all active governorates listed on the Checkout page, including Cairo, Giza, Alexandria, Delta governorates, and Upper Egypt.',
      ],
      paragraphsAr: [
        'يتوفر التوصيل لجميع المحافظات المفعّلة في صفحة الدفع، بما في ذلك القاهرة والجيزة والإسكندرية ومحافظات الدلتا والصعيد.',
      ],
    },
    {
      id: 'fees',
      headingEn: 'Shipping Fees & Free Shipping Threshold',
      headingAr: 'رسوم الشحن والحد المجاني',
      paragraphsEn: [
        'Shipping fees are calculated automatically at Checkout based on your selected governorate and store settings.',
      ],
      paragraphsAr: [
        'يتم احتساب رسوم الشحن تلقائياً في صفحة الدفع بناءً على المحافظة المختارة وإعدادات المتجر.',
      ],
      bulletsEn: [
        'Each governorate has a transparent shipping rate displayed in the Order Summary before you confirm your order.',
        'Orders meeting or exceeding the configured Free Shipping threshold qualify automatically for free delivery.',
      ],
      bulletsAr: [
        'تظهر تكلفة الشحن الخاصة بكل محافظة بوضوح في ملخص الطلب قبل تأكيد الشراء.',
        'تحصل الطلبات التي تصل إلى الحد المحدد للشحن المجاني على توصيل مجاني تلقائياً.',
      ],
    },
    {
      id: 'processing-eta',
      headingEn: 'Order Processing & Estimated Delivery Times',
      headingAr: 'تجهيز الطلب ومدة التوصيل المتوقعة',
      paragraphsEn: [
        'Orders are reviewed and prepared by our fulfillment team after confirmation. Estimated delivery windows depend on your governorate (as configured in Store Shipping Zones; typical local deliveries arrive within 1–5 business days, subject to courier schedules).',
      ],
      paragraphsAr: [
        'تتم مراجعة الطلبات وتجهيزها بعد التأكيد، وتختلف مدة التوصيل التقديرية حسب المحافظة وظروف شركات الشحن (عادةً من 1 إلى 5 أيام عمل).',
      ],
    },
    {
      id: 'tracking',
      headingEn: 'Tracking Your Order',
      headingAr: 'تتبع الطلب',
      paragraphsEn: [
        'After placing an order, you receive a unique order number (format: HS-YYYY-...). You can check live order status anytime on our Track Order page, and if you provide an email address at checkout, status updates are also sent to your inbox.',
      ],
      paragraphsAr: [
        'بعد إتمام الطلب تحصل على رقم طلب فريد، ويمكنك متابعة حالة الطلب في أي وقت عبر صفحة تتبع الطلب، كما تصلك تحديثات على بريدك الإلكتروني إذا قمت بإدخاله.',
      ],
    },
    {
      id: 'issues',
      headingEn: 'Delivery Issues & Incorrect Shipping Information',
      headingAr: 'مشكلات التوصيل أو بيانات العنوان غير الصحيحة',
      paragraphsEn: [
        'Please verify your full name, phone number, governorate, city, and street address carefully at checkout. Incorrect or incomplete contact details may delay courier delivery.',
        'If your shipment is delayed or you need to update delivery instructions, contact us promptly with your order number.',
      ],
      paragraphsAr: [
        'يرجى التأكد من صحة الاسم ورقم الهاتف والمحافظة والمدينة والعنوان التفصيلي عند الطلب لتفادي أي تأخير في التوصيل.',
        'في حال وجود تأخير أو حاجة لتعديل بيانات التوصيل، تواصل معنا فوراً برقم الطلب.',
      ],
    },
    {
      id: 'support',
      headingEn: 'Customer Support',
      headingAr: 'خدمة العملاء',
      paragraphsEn: [
        'For shipping inquiries, reach our team at info@homestation-eg.com, orders@homestation-eg.com, or WhatsApp / Phone: 01098336319.',
      ],
      paragraphsAr: [
        'لاستفسارات الشحن، تواصل معنا عبر info@homestation-eg.com أو واتساب / هاتف: 01098336319.',
      ],
    },
  ],
};

const RETURN_CONFIG: PolicyConfig = {
  slug: '/return-policy',
  icon: RefreshCw,
  titleEn: 'Return & Refund Policy',
  titleAr: 'سياسة الاسترجاع والاسترداد',
  introEn:
    'We want you to shop with confidence. Review our guidelines for returns, exchanges, damaged items, and refunds.',
  introAr:
    'نحرص على رضاك التام. تعرف على شروط الاسترجاع والاستبدال والتعامل مع المنتجات التالفة أو غير المطابقة.',
  seoDescEn: 'Home Station Return & Refund Policy — eligibility, condition requirements, damaged items, and support contact.',
  sections: [
    {
      id: 'eligibility',
      headingEn: 'Return Eligibility & Conditions',
      headingAr: 'شروط وأهلية الاسترجاع',
      paragraphsEn: [
        'Products are eligible for return or exchange review when kept in their original, unused condition.',
      ],
      paragraphsAr: [
        'تكون المنتجات مؤهلة لطلب الاسترجاع أو الاستبدال عند الاحتفاظ بها بحالتها الأصلية غير المستخدمة.',
      ],
      bulletsEn: [
        'Items must be unused, unwashed, and undamaged.',
        'Original packaging, tags, and all included set pieces must be intact.',
        'A valid Home Station order number is required to verify purchase.',
      ],
      bulletsAr: [
        'يجب أن يكون المنتج غير مستخدم وغير مغسول وبحالته الأصلية.',
        'يجب توفر التغليف الأصلي وجميع قطع الطقم كاملة.',
        'يجب تقديم رقم الطلب للتحقق من عملية الشراء.',
      ],
    },
    {
      id: 'non-returnable',
      headingEn: 'Non-Returnable Items',
      headingAr: 'المنتجات غير القابلة للاسترجاع',
      paragraphsEn: [
        'For hygiene and health reasons, bedding, pillows, mattress toppers/protectors, bathrobes, and towels that have been opened and used, washed, or soiled cannot be returned unless they arrived damaged or defective.',
      ],
      paragraphsAr: [
        'حرصاً على معايير النظافة والصحة العامة، لا يمكن استرجاع المفروشات أو المخدات أو واقيات المراتب أو أرواب الحمام والفوط بعد استخدامها أو غسلها إلا في حالة وجود عيب صناعة أو تلف عند الاستلام.',
      ],
    },
    {
      id: 'damaged-incorrect',
      headingEn: 'Damaged, Defective, or Incorrect Orders',
      headingAr: 'المنتجات التالفة أو الطلبات غير الصحيحة',
      paragraphsEn: [
        'If you receive a damaged, defective, or incorrect item, please inspect it upon delivery and contact our support team immediately with your order number and clear photos of the issue so we can arrange a replacement or resolution.',
      ],
      paragraphsAr: [
        'في حال استلام منتج تالف أو به عيب صناعة أو غير مطابق للطلب، يرجى التواصل معنا فوراً برقم الطلب وصور واضحة للمنتج ليتم استبداله أو معالجة المشكلة.',
      ],
    },
    {
      id: 'request-process',
      headingEn: 'How to Request a Return or Refund',
      headingAr: 'خطوات طلب الاسترجاع أو الاسترداد',
      paragraphsEn: [
        'To submit a return or exchange request, contact us via:',
      ],
      paragraphsAr: [
        'لتقديم طلب استرجاع أو استبدال، تواصل معنا عبر:',
      ],
      bulletsEn: [
        'WhatsApp / Phone: 01098336319 (include your Order Number and reason).',
        'Email: info@homestation-eg.com or our Contact Us form.',
      ],
      bulletsAr: [
        'واتساب أو هاتف: 01098336319 مع إرسال رقم الطلب وسبب الطلب.',
        'البريد الإلكتروني: info@homestation-eg.com أو نموذج تواصل معنا.',
      ],
    },
    {
      id: 'refunds',
      headingEn: 'Refund Processing & Methods',
      headingAr: 'إجراءات وطرق الاسترداد',
      paragraphsEn: [
        'Once a returned item is received and inspected by our team, approved refunds are processed according to the original payment method (or via Bank Transfer / wallet arrangement for Cash on Delivery orders). Exact refund timing depends on bank/transfer processing schedules and will be confirmed with you by our support team.',
      ],
      paragraphsAr: [
        'بعد استلام المرتجع وفحصه من فريقنا والموافقة عليه، يتم رد المبلغ وفق طريقة الدفع الأصلية أو بالتحويل البنكي لطلبات الدفع عند الاستلام، ويؤكد فريقنا معك تفاصيل وموعد التحويل.',
      ],
    },
  ],
};

const PRIVACY_CONFIG: PolicyConfig = {
  slug: '/privacy-policy',
  icon: Lock,
  titleEn: 'Privacy Policy',
  titleAr: 'سياسة الخصوصية',
  introEn:
    'Your privacy matters to Home Station. This policy explains what information we collect on our website and how it is used and protected.',
  introAr:
    'خصوصيتك مهمة لنا في هوم ستيشن. توضح هذه السياسة البيانات التي نجمعها وكيفية استخدامها وحمايتها.',
  seoDescEn: 'Home Station Privacy Policy — personal data collection, order processing, security, cookies, and privacy rights.',
  sections: [
    {
      id: 'collect',
      headingEn: 'Information We Collect',
      headingAr: 'المعلومات التي نجمعها',
      paragraphsEn: [
        'We only collect information necessary to process your orders, respond to inquiries, and operate your account:',
      ],
      paragraphsAr: [
        'نجمع فقط البيانات اللازمة لتنفيذ طلباتك والرد على استفساراتك وتشغيل حسابك:',
      ],
      bulletsEn: [
        'Order & Checkout Details: full name, phone number, optional email address, governorate, city, street address, and order notes.',
        'Account Registration: name, email address, optional phone number, and securely hashed password.',
        'Contact Form & Newsletter: name, email, phone/order number (if provided), message content, or newsletter email.',
      ],
      bulletsAr: [
        'بيانات الطلب والدفع: الاسم الكامل، رقم الهاتف، البريد الإلكتروني (اختياري)، المحافظة، المدينة، العنوان التفصيلي، وملاحظات الطلب.',
        'بيانات الحساب: الاسم، البريد الإلكتروني، رقم الهاتف، وكلمة المرور المشفرة.',
        'نموذج التواصل والنشرة البريدية: الاسم والبريد الإلكتروني والرسالة أو بريد الاشتراك.',
      ],
    },
    {
      id: 'use',
      headingEn: 'How We Use Your Information',
      headingAr: 'كيف نستخدم بياناتك',
      paragraphsEn: [
        'We use your information strictly to fulfill purchases, send order confirmations and status updates, answer customer support inquiries, manage inventory/shipping, and (if subscribed) send store updates.',
      ],
      paragraphsAr: [
        'نستخدم بياناتك فقط لتجهيز وتوصيل الطلبات، وإرسال تأكيدات وتحديثات الطلب، والرد على استفسارات الدعم، وإرسال العروض في حال الاشتراك بالنشرة البريدية.',
      ],
    },
    {
      id: 'protection',
      headingEn: 'Data Protection & Security',
      headingAr: 'حماية البيانات والأمان',
      paragraphsEn: [
        'We apply technical safeguards including HTTPS encryption in transit, bcrypt password hashing, HTTP-only authentication cookies, and role-based access control for administrative routes.',
      ],
      paragraphsAr: [
        'نطبق إجراءات حماية تقنية تشمل تشفير الاتصال HTTPS، وتشفير كلمات المرور، وملفات تعريف الارتباط الآمنة، وصلاحيات الوصول المحددة للوحة الإدارة.',
      ],
    },
    {
      id: 'third-party',
      headingEn: 'Third-Party Infrastructure & Services',
      headingAr: 'خدمات الطرف الثالث التقنية',
      paragraphsEn: [
        'Home Station operates on cloud hosting, managed MySQL/TiDB database infrastructure, optional media storage (such as Cloudinary), and transactional email delivery providers solely to run the store and deliver your orders.',
      ],
      paragraphsAr: [
        'تعتمد هوم ستيشن على خدمات استضافة سحابية وقاعدة بيانات مُدارة وخدمات تخزين صور وإرسال بريد إلكتروني فقط لتشغيل المتجر وتنفيذ طلباتك.',
      ],
    },
    {
      id: 'cookies',
      headingEn: 'Cookies & Local Storage',
      headingAr: 'ملفات تعريف الارتباط والتخزين المحلي',
      paragraphsEn: [
        'We use essential session/auth cookies (`hs_token`, `hs_sid`) and browser local storage (`hs_cart`, `hs_wishlist`, `hs_locale`) to keep your shopping cart, wishlist, language preference (English/Arabic), and login session working smoothly.',
      ],
      paragraphsAr: [
        'نستخدم ملفات تعريف ارتباط أساسية وتخزيناً محلياً لحفظ سلة التسوق والمفضلة واللغة المختارة وجلسة تسجيل الدخول.',
      ],
    },
    {
      id: 'rights',
      headingEn: 'Your Privacy Rights & Contact',
      headingAr: 'حقوق الخصوصية والتواصل',
      paragraphsEn: [
        'You may request access to, correction of, or deletion of your personal contact details by emailing info@homestation-eg.com or contacting us on WhatsApp at 01098336319.',
      ],
      paragraphsAr: [
        'يمكنك طلب مراجعة بياناتك الشخصية أو تعديلها أو حذفها عبر مراسلتنا على info@homestation-eg.com أو واتساب 01098336319.',
      ],
    },
  ],
};

const TERMS_CONFIG: PolicyConfig = {
  slug: '/terms',
  icon: FileText,
  titleEn: 'Terms & Conditions',
  titleAr: 'الشروط والأحكام',
  introEn:
    'Please read these Terms & Conditions carefully before browsing or placing an order on the Home Station website.',
  introAr:
    'يرجى قراءة الشروط والأحكام بعناية قبل تصفح موقع هوم ستيشن أو إتمام أي طلب.',
  seoDescEn: 'Home Station Terms & Conditions — website usage, product info, EGP pricing, payments, orders, and intellectual property.',
  sections: [
    {
      id: 'usage',
      headingEn: 'Website Usage',
      headingAr: 'استخدام الموقع',
      paragraphsEn: [
        'By accessing and placing orders on Home Station, you agree to provide accurate contact and delivery information and to use this website lawfully.',
      ],
      paragraphsAr: [
        'باستخدامك لموقع هوم ستيشن وإتمام الطلبات عليه، فإنك توافق على تقديم بيانات اتصال وتوصيل صحيحة واستخدام الموقع بشكل قانوني.',
      ],
    },
    {
      id: 'accounts',
      headingEn: 'Account Registration',
      headingAr: 'التسجيل والحسابات',
      paragraphsEn: [
        'You may shop as a guest or register an account to view order history. You are responsible for maintaining the confidentiality of your account password.',
      ],
      paragraphsAr: [
        'يمكنك الشراء كضيف أو إنشاء حساب لمتابعة سجل طلباتك، وتتحمل مسؤولية الحفاظ على سرية كلمة مرور حسابك.',
      ],
    },
    {
      id: 'products',
      headingEn: 'Product Information & Availability',
      headingAr: 'معلومات المنتجات وتوافر المخزون',
      paragraphsEn: [
        'We strive to display accurate product descriptions, dimensions, variations, and photography. Colors may vary slightly depending on screen calibration. All orders are subject to real-time stock availability.',
      ],
      paragraphsAr: [
        'نحرص على عرض مواصفات وصور دقيقة لجميع المنتجات، وقد تختلف درجات الألوان بشكل طفيف حسب إعدادات الشاشة. تخضع جميع الطلبات لتوافر المخزون الفعلي.',
      ],
    },
    {
      id: 'pricing-payment',
      headingEn: 'Pricing & Payment',
      headingAr: 'الأسعار وطرق الدفع',
      paragraphsEn: [
        'All product prices and shipping fees are listed in Egyptian Pounds (EGP). Available payment methods at checkout are Cash on Delivery (COD) and Bank Transfer.',
      ],
      paragraphsAr: [
        'جميع أسعار المنتجات ورسوم الشحن معروضة بالجنيه المصري، وطرق الدفع المتاحة حالياً هي الدفع عند الاستلام أو التحويل البنكي.',
      ],
    },
    {
      id: 'orders-cancel',
      headingEn: 'Order Confirmation & Cancellation',
      headingAr: 'تأكيد الطلب وإلغاؤه',
      paragraphsEn: [
        'Submitting checkout creates an order with a unique order number. If you need to modify or cancel an order before shipment, please contact us immediately via WhatsApp (01098336319) or info@homestation-eg.com.',
      ],
      paragraphsAr: [
        'عند إتمام الطلب يتم إنشاء رقم طلب فريد. إذا رغبت في تعديل أو إلغاء الطلب قبل الشحن، يرجى التواصل معنا فوراً عبر واتساب 01098336319 أو info@homestation-eg.com.',
      ],
    },
    {
      id: 'ip-liability',
      headingEn: 'Intellectual Property & Limitation of Liability',
      headingAr: 'الملكية الفكرية وحدود المسؤولية',
      paragraphsEn: [
        'All Home Station branding, logos, text, and product assets on this website belong to Home Station and may not be reproduced without permission. Home Station is not liable for indirect delays caused by force majeure or incorrect customer delivery details.',
        'We may update these Terms & Conditions periodically. For questions, contact info@homestation-eg.com.',
      ],
      paragraphsAr: [
        'جميع العلامات التجارية والشعارات والمحتوى والصور الخاصة بهوم ستيشن محمية ولا يجوز إعادة استخدامها دون إذن. قد يتم تحديث هذه الشروط دورياً، ولأي استفسار تواصل معنا عبر info@homestation-eg.com.',
      ],
    },
  ],
};

export function ShippingPolicyPage() {
  return <PolicyPageTemplate config={SHIPPING_CONFIG} />;
}

export function ReturnPolicyPage() {
  return <PolicyPageTemplate config={RETURN_CONFIG} />;
}

export function PrivacyPolicyPage() {
  return <PolicyPageTemplate config={PRIVACY_CONFIG} />;
}

export function TermsPage() {
  return <PolicyPageTemplate config={TERMS_CONFIG} />;
}

interface FaqItem {
  category: 'orders' | 'shipping' | 'returns' | 'products' | 'account';
  qEn: string;
  qAr: string;
  aEn: string;
  aAr: string;
  linkTo?: string;
  linkLabelEn?: string;
  linkLabelAr?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  // Orders & Payments
  {
    category: 'orders',
    qEn: 'How can I place an order?',
    qAr: 'كيف يمكنني تقديم طلب شراء؟',
    aEn: 'Browse our Shop, select your preferred size/color variation, click Add to Cart, and proceed to Checkout where you enter your delivery details and confirm your order.',
    aAr: 'تصفح المتجر، اختر المقاس واللون المناسب، أضف المنتج إلى السلة، ثم انتقل إلى صفحة إتمام الطلب لإدخال بيانات التوصيل وتأكيد الطلب.',
    linkTo: '/shop',
    linkLabelEn: 'Browse Shop',
    linkLabelAr: 'تصفح المتجر',
  },
  {
    category: 'orders',
    qEn: 'How can I confirm my order?',
    qAr: 'كيف يتم تأكيد طلبي؟',
    aEn: 'Immediately after submitting Checkout, you receive a unique Order Number on screen (and an email confirmation if you provided an email address).',
    aAr: 'فور إتمام الطلب يظهر لك رقم الطلب الفريد على الشاشة، كما تصلك رسالة تأكيد على بريدك الإلكتروني إذا قمت بإدخاله.',
  },
  {
    category: 'orders',
    qEn: 'Which payment methods are available?',
    qAr: 'ما هي طرق الدفع المتاحة؟',
    aEn: 'We currently accept Cash on Delivery (COD) and Bank Transfer.',
    aAr: 'نوفر حالياً الدفع عند الاستلام والتحويل البنكي.',
    linkTo: '/terms',
    linkLabelEn: 'View Terms & Payment Info',
    linkLabelAr: 'عرض الشروط وطرق الدفع',
  },
  {
    category: 'orders',
    qEn: 'Can I modify or cancel an order?',
    qAr: 'هل يمكنني تعديل أو إلغاء الطلب؟',
    aEn: 'Yes, if your order has not been shipped yet, contact us as soon as possible on WhatsApp (01098336319) or info@homestation-eg.com with your order number.',
    aAr: 'نعم، إذا لم يتم شحن الطلب بعد يمكنك التواصل معنا فوراً برقم الطلب عبر واتساب 01098336319 أو info@homestation-eg.com.',
  },
  {
    category: 'orders',
    qEn: 'How can I check my order status?',
    qAr: 'كيف أتحقق من حالة طلبي؟',
    aEn: 'Use our Track Order page by entering your order number, or sign in to My Account to view your order history.',
    aAr: 'استخدم صفحة تتبع الطلب بإدخال رقم الطلب، أو سجل الدخول إلى حسابي لعرض سجل طلباتك.',
    linkTo: '/track-order',
    linkLabelEn: 'Track Order',
    linkLabelAr: 'تتبع الطلب',
  },
  // Shipping & Delivery
  {
    category: 'shipping',
    qEn: 'Where do you deliver?',
    qAr: 'ما هي مناطق التوصيل المتاحة؟',
    aEn: 'We deliver nationwide across all active Egyptian governorates listed at Checkout (including Cairo, Giza, Alexandria, Delta, and Upper Egypt).',
    aAr: 'نوفر التوصيل لجميع المحافظات المفعلة في صفحة الدفع داخل مصر (القاهرة، الجيزة، الإسكندرية، الدلتا، والصعيد).',
    linkTo: '/shipping-policy',
    linkLabelEn: 'Read Shipping Policy',
    linkLabelAr: 'اقرأ سياسة الشحن',
  },
  {
    category: 'shipping',
    qEn: 'How much does shipping cost?',
    qAr: 'كم تبلغ تكلفة الشحن؟',
    aEn: 'Shipping fees are calculated automatically at Checkout based on your selected governorate, and orders above the configured Free Shipping threshold qualify for free delivery.',
    aAr: 'تُحسب رسوم الشحن تلقائياً في صفحة الدفع حسب المحافظة المختارة، وتتوفر خدمة الشحن المجاني عند تجاوز الحد المحدد.',
    linkTo: '/shipping-policy',
    linkLabelEn: 'View Shipping Details',
    linkLabelAr: 'تفاصيل الشحن',
  },
  {
    category: 'shipping',
    qEn: 'How long does delivery take?',
    qAr: 'كم تستغرق مدة التوصيل؟',
    aEn: 'Estimated delivery windows vary by governorate and courier schedule (typically 1–5 business days after processing).',
    aAr: 'تختلف مدة التوصيل التقديرية حسب المحافظة وجدول شركة الشحن (عادةً من 1 إلى 5 أيام عمل بعد التجهيز).',
  },
  {
    category: 'shipping',
    qEn: 'How can I track my order?',
    qAr: 'كيف يمكنني تتبع شحنتي؟',
    aEn: 'Enter your order number on the Track Order page anytime to view live status updates.',
    aAr: 'أدخل رقم طلبك في صفحة تتبع الطلب لمتابعة حالته مباشرة في أي وقت.',
    linkTo: '/track-order',
    linkLabelEn: 'Go to Track Order',
    linkLabelAr: 'الانتقال لتتبع الطلب',
  },
  {
    category: 'shipping',
    qEn: 'What happens if my order is delayed?',
    qAr: 'ماذا أفعل إذا تأخر طلبي؟',
    aEn: 'If your delivery takes longer than expected, reach out via WhatsApp (01098336319) or email orders@homestation-eg.com with your order number for an immediate follow-up.',
    aAr: 'في حال تأخر التوصيل، تواصل معنا برقم الطلب عبر واتساب 01098336319 أو orders@homestation-eg.com للمتابعة الفورية.',
  },
  // Returns & Refunds
  {
    category: 'returns',
    qEn: 'Can I return a product?',
    qAr: 'هل يمكنني إرجاع منتج؟',
    aEn: 'Unused, unwashed products in their original packaging with all pieces intact are eligible for return review.',
    aAr: 'المنتجات غير المستخدمة وغير المغسولة وفي تغليفها الأصلي بجميع قطعها مؤهلة لطلب الاسترجاع.',
    linkTo: '/return-policy',
    linkLabelEn: 'Read Return Policy',
    linkLabelAr: 'اقرأ سياسة الاسترجاع',
  },
  {
    category: 'returns',
    qEn: 'What should I do if my product arrives damaged?',
    qAr: 'ماذا أفعل إذا وصل المنتج تالفاً؟',
    aEn: 'Contact us right away on WhatsApp (01098336319) or info@homestation-eg.com with your order number and photos of the item so we can resolve it promptly.',
    aAr: 'تواصل معنا فوراً عبر واتساب 01098336319 أو info@homestation-eg.com مع إرسال رقم الطلب وصور المنتج لمعالجة الأمر سريعاً.',
  },
  {
    category: 'returns',
    qEn: 'How do I request a refund?',
    qAr: 'كيف أطلب استرداد المبلغ؟',
    aEn: 'Submit a request via our Contact Us page or WhatsApp with your order number so our team can inspect and process your return.',
    aAr: 'قدم طلباً عبر صفحة تواصل معنا أو واتساب مع ذكر رقم الطلب ليقوم فريقنا بمراجعته.',
    linkTo: '/contact',
    linkLabelEn: 'Contact Support',
    linkLabelAr: 'تواصل مع الدعم',
  },
  {
    category: 'returns',
    qEn: 'How long does a refund take?',
    qAr: 'كم يستغرق استرداد المبلغ؟',
    aEn: 'Approved refunds are processed after the returned item is received and inspected; timing depends on the refund/bank transfer method and will be confirmed by our team.',
    aAr: 'يتم تنفيذ الاسترداد بعد استلام المرتجع وفحصه والموافقة عليه، وتعتمد المدة على طريقة التحويل البنكي ويتم تأكيدها معك من فريقنا.',
  },
  // Products & Shopping
  {
    category: 'products',
    qEn: 'How can I find a specific product?',
    qAr: 'كيف أجد منتجاً محدداً؟',
    aEn: 'Use the Search icon in the header or filter by category, price, color, and size on the Shop page.',
    aAr: 'استخدم أيقونة البحث في الهيدر أو قم بالتصفية حسب القسم والسعر واللون والمقاس في صفحة المتجر.',
    linkTo: '/shop',
    linkLabelEn: 'Open Shop Filters',
    linkLabelAr: 'فتح المتجر',
  },
  {
    category: 'products',
    qEn: 'Are product images and descriptions accurate?',
    qAr: 'هل صور المنتجات والمواصفات دقيقة؟',
    aEn: 'Yes, each product page lists verified dimensions, materials, included pieces, and variation images. Minor screen color variations may occur.',
    aAr: 'نعم، توضح صفحة كل منتج المقاسات والخامات والقطع المشمولة وصور الاختيارات المتاحة، مع احتمالية اختلاف طفيف في درجات الألوان حسب الشاشة.',
  },
  {
    category: 'products',
    qEn: 'What should I do if a product is unavailable?',
    qAr: 'ماذا أفعل إذا كان المنتج غير متوفر؟',
    aEn: 'Add the item to your Wishlist or message us on WhatsApp (01098336319) to check restock availability.',
    aAr: 'يمكنك حفظ المنتج في المفضلة أو مراسلتنا على واتساب 01098336319 للاستفسار عن موعد توفره.',
  },
  {
    category: 'products',
    qEn: 'Can I contact customer support about a product?',
    qAr: 'هل يمكنني الاستفسار عن منتج قبل الشراء؟',
    aEn: 'Of course! Reach out via our Contact Us form, email info@homestation-eg.com, or WhatsApp 01098336319.',
    aAr: 'بالتأكيد! تواصل معنا عبر صفحة اتصل بنا أو البريد info@homestation-eg.com أو واتساب 01098336319.',
  },
  // Account & Support
  {
    category: 'account',
    qEn: 'Do I need an account to order?',
    qAr: 'هل أحتاج إلى حساب لإتمام الطلب؟',
    aEn: 'No, you can complete Checkout as a guest, or create an account to save your details and view past orders.',
    aAr: 'لا، يمكنك إتمام الطلب كضيف أو إنشاء حساب لحفظ بياناتك ومتابعة طلباتك.',
    linkTo: '/account',
    linkLabelEn: 'My Account',
    linkLabelAr: 'حسابي',
  },
  {
    category: 'account',
    qEn: 'How can I contact Home Station?',
    qAr: 'كيف أتواصل مع هوم ستيشن؟',
    aEn: 'Reach us via Phone/WhatsApp (01098336319), email (info@homestation-eg.com for general inquiries, orders@homestation-eg.com for orders), or our Contact Us page.',
    aAr: 'تواصل معنا عبر الهاتف أو واتساب 01098336319، أو البريد info@homestation-eg.com، أو صفحة تواصل معنا.',
    linkTo: '/contact',
    linkLabelEn: 'Go to Contact Us',
    linkLabelAr: 'صفحة تواصل معنا',
  },
  {
    category: 'account',
    qEn: 'How can I update my contact information?',
    qAr: 'كيف أحدث بيانات التواصل الخاصة بي؟',
    aEn: 'Sign in to your account or contact info@homestation-eg.com if you need to update details on an existing order.',
    aAr: 'سجل الدخول إلى حسابك أو راسلنا على info@homestation-eg.com لتحديث بيانات طلب قائم.',
  },
];

export function FaqPage() {
  const { locale, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<'all' | FaqItem['category']>('all');
  const [openKey, setOpenKey] = useState<string | null>('0');

  useEffect(() => {
    document.title =
      locale === 'ar' ? 'الأسئلة الشائعة | هوم ستيشن' : 'Frequently Asked Questions | Home Station';
  }, [locale]);

  const categories: Array<{ id: 'all' | FaqItem['category']; labelEn: string; labelAr: string }> = [
    { id: 'all', labelEn: 'All Topics', labelAr: 'جميع المواضيع' },
    { id: 'orders', labelEn: 'Orders & Payments', labelAr: 'الطلبات والدفع' },
    { id: 'shipping', labelEn: 'Shipping & Delivery', labelAr: 'الشحن والتوصيل' },
    { id: 'returns', labelEn: 'Returns & Refunds', labelAr: 'الاسترجاع والاسترداد' },
    { id: 'products', labelEn: 'Products & Shopping', labelAr: 'المنتجات والتسوق' },
    { id: 'account', labelEn: 'Account & Support', labelAr: 'الحساب والدعم' },
  ];

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (activeCat !== 'all' && item.category !== activeCat) return false;
      if (!q) return true;
      return (
        item.qEn.toLowerCase().includes(q) ||
        item.aEn.toLowerCase().includes(q) ||
        item.qAr.toLowerCase().includes(q) ||
        item.aAr.toLowerCase().includes(q)
      );
    });
  }, [activeCat, search]);

  return (
    <div className="bg-[#F8F5EF]">
      {/* Hero + Search */}
      <section className="bg-[#0D1B4C] text-white border-b-4 border-[#D99B26]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 text-center space-y-5">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center justify-center gap-2"
          >
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">FAQ</span>
          </nav>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            {locale === 'ar' ? 'كيف يمكننا مساعدتك؟' : 'Frequently Asked Questions'}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl mx-auto">
            {locale === 'ar'
              ? 'ابحث في الأسئلة الشائعة حول الطلبات، الشحن، الاسترجاع، والمنتجات.'
              : 'Find quick, accurate answers about orders, shipping across Egypt, returns, products, and support.'}
          </p>

          <div className="max-w-xl mx-auto relative pt-2">
            <Search className="w-5 h-5 text-[#0D1B4C]/60 absolute start-4 top-1/2 -translate-y-1/2 mt-1" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={locale === 'ar' ? 'ابحث عن سؤال...' : 'Search questions (e.g. shipping, return, payment)...'}
              className="w-full ps-12 pe-4 py-3.5 rounded-2xl bg-white text-[#282522] text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-[#D99B26]"
            />
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeCat === cat.id
                  ? 'bg-[#0D1B4C] text-white shadow-md'
                  : 'bg-white text-[#0D1B4C] border border-[#C8B79E]/50 hover:border-[#0D1B4C]'
              }`}
            >
              {locale === 'ar' ? cat.labelAr : cat.labelEn}
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-[#C8B79E]/35 space-y-3">
              <p className="font-bold text-[#0D1B4C]">
                {locale === 'ar' ? 'لم يتم العثور على نتائج مطابقة.' : 'No matching questions found.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCat('all');
                }}
                className="text-xs font-bold text-[#D99B26] hover:underline cursor-pointer"
              >
                {locale === 'ar' ? 'إعادة ضبط البحث' : 'Reset Search'}
              </button>
            </div>
          ) : (
            filteredFaqs.map((item, idx) => {
              const key = `${item.category}-${idx}`;
              const isOpen = openKey === key;
              return (
                <div
                  key={key}
                  className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-xs overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-start font-bold text-sm sm:text-base text-[#0D1B4C] hover:bg-[#F8F5EF]/50 transition-colors cursor-pointer"
                  >
                    <span>{locale === 'ar' ? item.qAr : item.qEn}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#D99B26] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 pt-2 text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-[#EEE6D9] space-y-2.5">
                          <p>{locale === 'ar' ? item.aAr : item.aEn}</p>
                          {item.linkTo && (
                            <Link
                              to={item.linkTo}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26]"
                            >
                              <span>{locale === 'ar' ? item.linkLabelAr : item.linkLabelEn}</span>
                              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                            </Link>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* Contact Support CTA */}
        <div className="rounded-3xl bg-[#0D1B4C] text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-[#D99B26]/30">
          <div className="space-y-1.5 text-center md:text-start">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#D99B26]">
              <ShieldCheck className="w-4 h-4" />
              <span>{locale === 'ar' ? 'دعم هوم ستيشن' : 'HOME STATION SUPPORT'}</span>
            </div>
            <h2 className="text-2xl font-extrabold">
              {locale === 'ar' ? 'لم تجد إجابتك؟ تواصل معنا مباشرة' : "Didn't Find Your Answer? Reach Out Directly"}
            </h2>
            <p className="text-xs sm:text-sm text-white/80">
              {locale === 'ar'
                ? 'فريقنا جاهز للرد على استفساراتك عبر البريد أو الهاتف أو واتساب.'
                : 'Our team is happy to assist you via Contact Form, email, or WhatsApp.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D99B26] hover:bg-[#E8B857] text-[#0D1B4C] font-bold text-xs sm:text-sm"
            >
              <Mail className="w-4 h-4" />
              <span>{locale === 'ar' ? 'صفحة التواصل' : 'Contact Us'}</span>
            </Link>
            <a
              href="https://wa.me/201098336319"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/30 hover:bg-white/10 text-white font-semibold text-xs sm:text-sm"
            >
              <MessageCircle className="w-4 h-4 text-[#D99B26]" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
