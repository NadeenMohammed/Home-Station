import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Building2, MapPin } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { HotelPartner } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

function PartnerImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-[#E9E1D4]/50 flex flex-col items-center justify-center text-[#101D46]/40 gap-2">
        <Building2 className="w-10 h-10 stroke-[1.4]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
    />
  );
}

export function HotelPartnersPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { locale } = useLanguage();
  const isAr = locale === 'ar';

  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    const content = isAr
      ? 'تعرّف على شركاء هوم ستيشن من الفنادق والمنتجعات الفاخرة التي تثق بمفروشاتنا لتقديم راحة استثنائية.'
      : 'Explore Home Station hotel, resort, and hospitality partners trusted for exceptional bedding comfort and timeless luxury.';
    if (metaDesc) {
      metaDesc.setAttribute('content', content);
    } else {
      const m = document.createElement('meta');
      m.name = 'description';
      m.content = content;
      document.head.appendChild(m);
    }
  }, [isAr]);

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ['hotel-partners-public'],
    queryFn: () => apiFetch<{ partners: HotelPartner[] }>('/api/hotel-partners'),
    enabled: !slug,
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['hotel-partner-detail', slug],
    queryFn: () => apiFetch<{ partner: HotelPartner }>(`/api/hotel-partners/${slug}`),
    enabled: Boolean(slug),
  });

  // Single Partner Detail View (/hotel-partners/:slug)
  if (slug) {
    const partner = detailData?.partner;
    if (partner) {
      document.title = `${partner.name} | ${isAr ? 'شركاؤنا من الفنادق - هوم ستيشن' : 'Our Hotel Partners | Home Station'}`;
    }

    return (
      <div className="bg-[#F8F6F1] min-h-[70vh] py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Link
            to="/hotel-partners"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#101D46] hover:text-[#D9A12E] transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
            <span>{isAr ? 'العودة إلى شركاؤنا من الفنادق' : 'Back to Our Hotel Partners'}</span>
          </Link>

          {detailLoading ? (
            <div className="bg-white rounded-3xl border border-[#E9E1D4] p-10 animate-pulse space-y-6">
              <div className="aspect-[16/9] rounded-2xl bg-[#E9E1D4]/60" />
              <div className="h-8 w-64 bg-[#E9E1D4]/60 rounded" />
            </div>
          ) : !partner ? (
            <div className="bg-white rounded-3xl border border-[#E9E1D4] p-12 text-center space-y-4">
              <Building2 className="w-10 h-10 text-[#D9A12E] mx-auto" />
              <h1 className="font-serif text-2xl font-bold text-[#101D46]">
                {isAr ? 'الشريك غير موجود' : 'Partner Not Found'}
              </h1>
              <Link
                to="/hotel-partners"
                className="inline-block px-6 py-2.5 rounded-xl bg-[#101D46] text-white text-xs font-bold uppercase tracking-wider"
              >
                {isAr ? 'عرض جميع الشركاء' : 'View All Partners'}
              </Link>
            </div>
          ) : (
            <motion.article
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="bg-white rounded-3xl overflow-hidden border border-[#E9E1D4] shadow-sm"
            >
              <div className="aspect-[16/9] w-full bg-[#E9E1D4]/40 overflow-hidden group">
                <PartnerImage src={partner.imageUrl} alt={partner.name} />
              </div>
              <div className="p-8 sm:p-12 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D9A12E]">
                      {isAr ? 'شريك ضيافة معتمد' : 'Hospitality Partner'}
                    </p>
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#101D46]">
                      {partner.name}
                    </h1>
                    {partner.location && (
                      <p className="inline-flex items-center gap-1.5 text-sm text-[#292929]/75">
                        <MapPin className="w-4 h-4 text-[#D9A12E]" />
                        <span>{partner.location}</span>
                      </p>
                    )}
                  </div>

                  {partner.websiteUrl && (
                    <a
                      href={partner.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101D46] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#192b63] transition-colors"
                    >
                      <span>{isAr ? 'زيارة الموقع الرسمي' : 'Visit Official Website'}</span>
                      <ArrowUpRight className="w-4 h-4 text-[#D9A12E]" />
                    </a>
                  )}
                </div>

                {partner.description && (
                  <p className="text-base text-[#292929]/85 leading-relaxed whitespace-pre-line pt-2 border-t border-[#E9E1D4]">
                    {partner.description}
                  </p>
                )}
              </div>
            </motion.article>
          )}
        </div>
      </div>
    );
  }

  const partners = listData?.partners || [];

  const REGION_ORDER = ['Red Sea', 'Cairo', 'South Sinai'];
  const REGION_LABELS_AR: Record<string, string> = {
    'Red Sea': 'البحر الأحمر',
    Cairo: 'القاهرة',
    'South Sinai': 'جنوب سيناء',
  };

  const groupedRegions = (() => {
    const map = new Map<string, HotelPartner[]>();
    for (const p of partners) {
      const region = p.location?.trim() || (isAr ? 'شركاء آخرون' : 'Other Locations');
      const arr = map.get(region) || [];
      arr.push(p);
      map.set(region, arr);
    }
    const keys = Array.from(map.keys()).sort((a, b) => {
      const ia = REGION_ORDER.indexOf(a);
      const ib = REGION_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
    return keys.map((region) => ({
      region,
      label: isAr ? REGION_LABELS_AR[region] || region : region,
      items: map.get(region) || [],
    }));
  })();

  return (
    <div className="bg-[#F8F6F1] min-h-[75vh]">
      {/* Editorial Hero Section */}
      <section className="bg-[#101D46] text-[#F8F6F1] border-b border-[#D9A12E]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center space-y-4">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D9A12E]"
          >
            {isAr ? 'شراكات الضيافة الفاخرة' : 'Hospitality Partnerships'}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white"
          >
            {isAr ? 'شركاؤنا من الفنادق' : 'Our Hotel Partners'}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-sm sm:text-base text-[#E9E1D4] max-w-2xl mx-auto font-light leading-relaxed"
          >
            {isAr
              ? 'شركاء ضيافة موثوقون. راحة استثنائية.'
              : 'Trusted Hospitality Partners. Exceptional Comfort.'}
          </motion.p>
        </div>
      </section>

      {/* Partners Editorial Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        {listLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl overflow-hidden border border-[#E9E1D4] animate-pulse"
              >
                <div className="aspect-[16/10] bg-[#E9E1D4]/60" />
                <div className="p-6 space-y-3">
                  <div className="h-5 w-2/3 bg-[#E9E1D4]/60 rounded" />
                  <div className="h-3 w-1/3 bg-[#E9E1D4]/50 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : partners.length === 0 ? (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#E9E1D4] p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F8F6F1] border border-[#E9E1D4] flex items-center justify-center mx-auto text-[#D9A12E]">
              <Building2 className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#101D46]">
              {isAr ? 'شراكات الضيافة لدينا' : 'Hospitality Collaborations'}
            </h2>
            <p className="text-sm text-[#292929]/75 leading-relaxed">
              {isAr
                ? 'نستعرض هنا الفنادق والمنتجعات الشريكة فور إضافتها. تواصل معنا لاستكشاف حلول التجهيز الفندقي من هوم ستيشن.'
                : 'Our featured hotel and resort partners will appear here as they are published. Contact our team to discuss hospitality bedding partnerships.'}
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#101D46] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#192b63] transition-colors"
            >
              <span>{isAr ? 'تواصل معنا' : 'Partner With Us'}</span>
              <ArrowUpRight className="w-4 h-4 text-[#D9A12E]" />
            </Link>
          </div>
        ) : (
          <div className="space-y-16">
            {groupedRegions.map((group) => (
              <div key={group.region} className="space-y-7">
                <div className="flex items-end justify-between gap-4 border-b border-[#E9E1D4] pb-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A12E]">
                      {isAr ? 'المنطقة' : 'Region'}
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#101D46]">
                      {group.label}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#292929]/60">
                    {group.items.length}{' '}
                    {isAr
                      ? group.items.length === 1
                        ? 'شريك'
                        : 'شركاء'
                      : group.items.length === 1
                        ? 'Partner'
                        : 'Partners'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {group.items.map((partner, idx) => (
                    <motion.article
                      key={partner.id}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.25) }}
                      className="group bg-white rounded-2xl overflow-hidden border border-[#E9E1D4] hover:border-[#D9A12E]/60 shadow-[0_6px_24px_rgba(16,29,70,0.04)] hover:shadow-[0_14px_34px_rgba(16,29,70,0.08)] transition-all duration-300 flex flex-col"
                    >
                      <Link
                        to={`/hotel-partners/${partner.slug}`}
                        className="block aspect-[16/10] w-full bg-[#E9E1D4]/40 overflow-hidden"
                      >
                        <PartnerImage src={partner.imageUrl} alt={partner.name} />
                      </Link>

                      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <Link to={`/hotel-partners/${partner.slug}`} className="block">
                            <h3 className="font-serif text-xl font-bold text-[#101D46] group-hover:text-[#D9A12E] transition-colors">
                              {partner.name}
                            </h3>
                          </Link>

                          {partner.location && (
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292929]/70">
                              <MapPin className="w-3.5 h-3.5 text-[#D9A12E] shrink-0" />
                              <span>{partner.location}</span>
                            </p>
                          )}

                          {partner.description && (
                            <p className="text-sm text-[#292929]/80 leading-relaxed line-clamp-3 pt-1">
                              {partner.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E9E1D4]/80">
                          <Link
                            to={`/hotel-partners/${partner.slug}`}
                            className="text-xs font-bold uppercase tracking-[0.12em] text-[#101D46] hover:text-[#D9A12E] transition-colors"
                          >
                            {isAr ? 'عرض التفاصيل' : 'View Partner'}
                          </Link>

                          {partner.websiteUrl && (
                            <a
                              href={partner.websiteUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D9A12E] hover:underline"
                            >
                              <span>{isAr ? 'الموقع الرسمي' : 'Website'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
