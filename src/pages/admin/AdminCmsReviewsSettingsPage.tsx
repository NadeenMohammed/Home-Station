import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ExternalLink, Eye, EyeOff, Facebook, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Banner, Product, Review } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useToast } from '../../contexts/ToastContext';
import { MediaPickerField } from '../../components/admin/MediaPickerField';

interface ShippingZoneItem {
  id: number;
  governorate: string;
  baseFee: number | string;
  freeAbove: number | string | null;
  etaDays: string | null;
  isActive: boolean;
}

export function AdminContentPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [placement, setPlacement] = useState('HERO');
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/hero-bedroom.jpg');
  const [ctaLink, setCtaLink] = useState('/shop');

  const defaultIgSlots = [
    { titleEn: 'Morning Linen', ctaLink: 'https://www.instagram.com/home.station23', imageUrl: '/images/hero-bedroom.jpg' },
    { titleEn: 'Egyptian Cotton', ctaLink: 'https://www.instagram.com/home.station23', imageUrl: '/images/products/bedsheet-set.jpg' },
    { titleEn: 'Gold Piped Duvet', ctaLink: 'https://www.instagram.com/home.station23', imageUrl: '/images/products/duvet-set.jpg' },
    { titleEn: 'Spa Collection', ctaLink: 'https://www.instagram.com/home.station23', imageUrl: '/images/products/towels-bathrobe.jpg' },
  ];
  const [igSlots, setIgSlots] = useState(defaultIgSlots);
  const [savingIg, setSavingIg] = useState(false);

  const [seo, setSeo] = useState<Record<string, string>>({
    home_seo_title_en: '',
    home_seo_title_ar: '',
    home_seo_description_en: '',
    home_seo_description_ar: '',
    home_seo_keywords_en: '',
    home_seo_keywords_ar: '',
    home_og_image: '',
  });
  const [savingSeo, setSavingSeo] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-cms'],
    queryFn: () => apiFetch<{ banners: Banner[]; settings: Record<string, string> }>('/api/cms'),
  });

  useEffect(() => {
    if (data?.settings) {
      setSeo((prev) => ({
        ...prev,
        home_seo_title_en: data.settings.home_seo_title_en || '',
        home_seo_title_ar: data.settings.home_seo_title_ar || '',
        home_seo_description_en: data.settings.home_seo_description_en || '',
        home_seo_description_ar: data.settings.home_seo_description_ar || '',
        home_seo_keywords_en: data.settings.home_seo_keywords_en || '',
        home_seo_keywords_ar: data.settings.home_seo_keywords_ar || '',
        home_og_image: data.settings.home_og_image || '',
      }));
    }
  }, [data]);

  useEffect(() => {
    const existingIg = (data?.banners || []).filter((b) => b.placement === 'INSTAGRAM');
    if (existingIg.length > 0) {
      setIgSlots(
        [0, 1, 2, 3].map((idx) => ({
          titleEn: existingIg[idx]?.titleEn || defaultIgSlots[idx].titleEn,
          ctaLink: existingIg[idx]?.ctaLink || 'https://www.instagram.com/home.station23',
          imageUrl: existingIg[idx]?.imageUrl || defaultIgSlots[idx].imageUrl,
        }))
      );
    }
  }, [data]);

  const handleSaveInstagramGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingIg(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({ type: 'instagram_gallery', items: igSlots }),
      });
      showToast(
        locale === 'ar' ? 'تم حفظ صور معرض إنستجرام بنجاح' : 'Instagram gallery updated!',
        'success'
      );
      qc.invalidateQueries({ queryKey: ['admin-cms'] });
      qc.invalidateQueries({ queryKey: ['cms-home'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save gallery', 'error');
    } finally {
      setSavingIg(false);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({ type: 'settings', settings: seo }),
      });
      showToast(locale === 'ar' ? 'تم حفظ إعدادات SEO للصفحة الرئيسية' : 'Homepage SEO saved', 'success');
      qc.invalidateQueries({ queryKey: ['admin-cms'] });
      qc.invalidateQueries({ queryKey: ['cms-home'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save SEO', 'error');
    } finally {
      setSavingSeo(false);
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'banner',
          placement,
          titleEn,
          titleAr,
          imageUrl,
          ctaLink,
          isActive: true,
        }),
      });
      showToast('Banner saved', 'success');
      setTitleEn('');
      setTitleAr('');
      qc.invalidateQueries({ queryKey: ['admin-cms'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    }
  };

  const handleDeleteBanner = async (id: number) => {
    await apiFetch(`/api/cms?bannerId=${id}`, { method: 'DELETE' });
    showToast('Banner deleted', 'success');
    qc.invalidateQueries({ queryKey: ['admin-cms'] });
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.content}</h1>

      {/* Instagram Gallery Manager (@home.station23) */}
      <form onSubmit={handleSaveInstagramGallery} className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-[#0D1B4C]">
              {locale === 'ar' ? 'معرض صور إنستجرام (@home.station23)' : 'Instagram Gallery (@home.station23 — 4 Photos)'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {locale === 'ar'
                ? 'ارفع أو اختر 4 صور تظهر في قسم Follow @home.station23 بالصفحة الرئيسية.'
                : 'Upload or select the 4 photos displayed in the Follow @home.station23 section on the homepage.'}
            </p>
          </div>
          <button
            type="submit"
            disabled={savingIg}
            className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-60"
          >
            {savingIg ? (locale === 'ar' ? 'جاري الحفظ...' : 'Saving...') : locale === 'ar' ? 'حفظ معرض الصور' : 'Save Instagram Gallery'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {igSlots.map((slot, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40 space-y-3">
              <p className="text-xs font-extrabold text-[#0D1B4C]">
                {locale === 'ar' ? `صورة ${idx + 1}` : `Photo ${idx + 1}`}
              </p>
              <MediaPickerField
                label={locale === 'ar' ? 'الصورة' : 'Image'}
                value={slot.imageUrl}
                onChange={(url) =>
                  setIgSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, imageUrl: url } : s)))
                }
              />
              <input
                value={slot.titleEn}
                onChange={(e) =>
                  setIgSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, titleEn: e.target.value } : s)))
                }
                placeholder="Caption / Alt"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E] text-xs"
              />
              <input
                value={slot.ctaLink}
                onChange={(e) =>
                  setIgSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, ctaLink: e.target.value } : s)))
                }
                placeholder="Instagram Post URL"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E] text-xs"
              />
            </div>
          ))}
        </div>
      </form>

      <form onSubmit={handleAddBanner} className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
        <h2 className="font-bold text-base text-[#0D1B4C]">Add / Update Banner</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <select value={placement} onChange={(e) => setPlacement(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-[#C8B79E]">
            <option value="HERO">HERO</option>
            <option value="PROMO_MID">PROMO_MID</option>
            <option value="INSTAGRAM">INSTAGRAM</option>
          </select>
          <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (EN)" className="px-3.5 py-2.5 rounded-xl border border-[#C8B79E]" />
          <input required value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="العنوان (AR)" dir="rtl" className="px-3.5 py-2.5 rounded-xl border border-[#C8B79E]" />
          <input value={ctaLink} onChange={(e) => setCtaLink(e.target.value)} placeholder="CTA Link (/shop)" className="px-3.5 py-2.5 rounded-xl border border-[#C8B79E]" />
          <div className="sm:col-span-2">
            <MediaPickerField label="Banner Image" value={imageUrl} onChange={setImageUrl} />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold h-fit self-end">Save Banner</button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data?.banners || []).map((b) => (
          <div key={b.id} className="bg-white rounded-2xl p-4 border border-[#C8B79E]/35 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img src={b.imageUrl} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEE6D9] text-[#0D1B4C]">{b.placement}</span>
                <p className="font-bold text-sm text-[#0D1B4C] truncate mt-1">{b.titleEn}</p>
              </div>
            </div>
            <button type="button" onClick={() => handleDeleteBanner(b.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Homepage SEO Settings */}
      <form onSubmit={handleSaveSeo} className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
        <div>
          <h2 className="font-bold text-base text-[#0D1B4C]">
            {locale === 'ar' ? 'إعدادات SEO للصفحة الرئيسية' : 'Homepage SEO Settings'}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {locale === 'ar'
              ? 'تحديث عنوان الصفحة ووصف البحث ووسوم المشاركة تلقائياً في الصفحة الرئيسية.'
              : 'Automatically updates document title, meta description, keywords, and Open Graph tags on the live homepage.'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">SEO Title (EN)</label>
            <input
              value={seo.home_seo_title_en}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_title_en: e.target.value }))}
              placeholder="Home Station | Luxury Bedding & Home Textiles"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">عنوان SEO (AR)</label>
            <input
              dir="rtl"
              value={seo.home_seo_title_ar}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_title_ar: e.target.value }))}
              placeholder="هوم ستيشن | مفروشات السرير الفاخرة والمنسوجات المنزلية"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Meta Description (EN)</label>
            <textarea
              rows={2}
              value={seo.home_seo_description_en}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_description_en: e.target.value }))}
              placeholder="Shop organic cotton bed sheets, luxury quilts, ergonomic pillows..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">وصف الميتا (AR)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={seo.home_seo_description_ar}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_description_ar: e.target.value }))}
              placeholder="تسوق ملايات القطن العضوي، الألحفة الفاخرة، والمخدات الطبية..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Keywords (EN)</label>
            <input
              value={seo.home_seo_keywords_en}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_keywords_en: e.target.value }))}
              placeholder="bed sheets, quilts, pillows, home station, egypt"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">الكلمات المفتاحية (AR)</label>
            <input
              dir="rtl"
              value={seo.home_seo_keywords_ar}
              onChange={(e) => setSeo((p) => ({ ...p, home_seo_keywords_ar: e.target.value }))}
              placeholder="ملايات سرير، ألحفة، مخدات، هوم ستيشن"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div className="sm:col-span-2">
            <MediaPickerField
              label="Open Graph Social Share Image (og:image)"
              value={seo.home_og_image}
              onChange={(url) => setSeo((p) => ({ ...p, home_og_image: url }))}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSeo}
          className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
        >
          {savingSeo ? (locale === 'ar' ? 'جاري الحفظ...' : 'Saving...') : locale === 'ar' ? 'حفظ إعدادات SEO' : 'Save Homepage SEO'}
        </button>
      </form>
    </div>
  );
}

export function AdminReviewsPage() {
  const { locale, t } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [showImport, setShowImport] = useState(false);
  const [fbAuthor, setFbAuthor] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [fbDate, setFbDate] = useState('');
  const [fbUrl, setFbUrl] = useState('https://www.facebook.com/homestat1on/reviews');
  const [fbProductId, setFbProductId] = useState<string>('');
  const [fbShowOnHome, setFbShowOnHome] = useState(true);
  const [importing, setImporting] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => apiFetch<{ reviews: Review[] }>('/api/reviews'),
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin-reviews-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?limit=50'),
    enabled: showImport,
  });

  const moderate = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch('/api/reviews', { method: 'PATCH', body: JSON.stringify({ id, status }) });
    showToast(`Review ${status.toLowerCase()}`, 'success');
    qc.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const toggleShowOnHome = async (id: number, current: boolean) => {
    await apiFetch('/api/reviews', {
      method: 'PATCH',
      body: JSON.stringify({ id, showOnHome: !current }),
    });
    showToast(!current ? 'Added to homepage' : 'Hidden from homepage', 'success');
    qc.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const remove = async (id: number) => {
    await apiFetch(`/api/reviews?id=${id}`, { method: 'DELETE' });
    showToast('Review deleted', 'success');
    qc.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const handleImportFacebook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbAuthor.trim() || !fbComment.trim()) return;
    setImporting(true);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          source: 'FACEBOOK',
          authorName: fbAuthor.trim(),
          rating: fbRating,
          comment: fbComment.trim(),
          reviewDate: fbDate.trim(),
          sourceUrl: fbUrl.trim() || 'https://www.facebook.com/homestat1on/reviews',
          productId: fbProductId ? Number(fbProductId) : null,
          showOnHome: fbShowOnHome,
          status: 'APPROVED',
        }),
      });
      showToast(isAr ? 'تم استيراد تقييم فيسبوك بنجاح' : 'Facebook review imported', 'success');
      setFbAuthor('');
      setFbComment('');
      setFbDate('');
      setFbProductId('');
      setShowImport(false);
      qc.invalidateQueries({ queryKey: ['admin-reviews'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.reviews}</h1>
        <div className="flex items-center gap-2.5">
          <a
            href="https://www.facebook.com/homestat1on/reviews"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#C8B79E]/60 text-xs font-bold text-[#0D1B4C] hover:border-[#0D1B4C]"
          >
            <Facebook className="w-3.5 h-3.5 text-[#1877F2]" />
            <span>{isAr ? 'فتح تقييمات فيسبوك' : 'Open Facebook Reviews'}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => setShowImport((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'استيراد تقييم فيسبوك' : 'Import Facebook Review'}</span>
          </button>
        </div>
      </div>

      {showImport && (
        <form
          onSubmit={handleImportFacebook}
          className="bg-white rounded-2xl p-6 border border-[#C8B79E]/45 shadow-sm space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0D1B4C]">
                {isAr ? 'استيراد تقييم حقيقي من صفحة فيسبوك' : 'Import Genuine Facebook Customer Review'}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {isAr
                  ? 'بسبب قيود تسجيل الدخول في فيسبوك، انسخ نص التقييم الأصلي كما ظهر تماماً على صفحة فيسبوك مع اسم العميل ورابط التقييم.'
                  : 'Facebook reviews require login access. Paste the exact customer wording, display name, date, and source URL from facebook.com/homestat1on/reviews.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {isAr ? 'اسم العميل كما يظهر في فيسبوك *' : 'Reviewer Display Name *'}
              </label>
              <input
                required
                value={fbAuthor}
                onChange={(e) => setFbAuthor(e.target.value)}
                placeholder="e.g. Nadia Hassan"
                className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {isAr ? 'التقييم *' : 'Rating *'}
              </label>
              <select
                value={fbRating}
                onChange={(e) => setFbRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm bg-white"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} ★
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {isAr ? 'تاريخ التقييم (اختياري)' : 'Original Date (Optional)'}
              </label>
              <input
                value={fbDate}
                onChange={(e) => setFbDate(e.target.value)}
                placeholder="e.g. August 2026"
                className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-600 mb-1">
              {isAr ? 'نص التقييم الأصلي (بدون تعديل) *' : 'Original Review Text (Preserve Exact Wording) *'}
            </label>
            <textarea
              required
              rows={3}
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {isAr ? 'رابط التقييم على فيسبوك' : 'Original Facebook Review URL'}
              </label>
              <input
                type="url"
                value={fbUrl}
                onChange={(e) => setFbUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1">
                {isAr ? 'ربط بمنتج (فقط إذا ذكره التقييم صراحة)' : 'Link to Product (Only if explicitly named)'}
              </label>
              <select
                value={fbProductId}
                onChange={(e) => setFbProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#C8B79E]/60 text-sm bg-white"
              >
                <option value="">{isAr ? 'تقييم عام للمتجر (بدون منتج)' : 'General Store Review (No specific product)'}</option>
                {(productsData?.products || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalizedText(p.translations, locale, 'name')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D1B4C] cursor-pointer">
              <input
                type="checkbox"
                checked={fbShowOnHome}
                onChange={(e) => setFbShowOnHome(e.target.checked)}
                className="rounded accent-[#0D1B4C] w-4 h-4"
              />
              <span>{isAr ? 'عرض في الصفحة الرئيسية' : 'Display on Homepage Customer Reviews'}</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="px-4 py-2 rounded-xl border border-[#C8B79E] text-xs font-semibold"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={importing}
                className="px-5 py-2 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] disabled:opacity-60"
              >
                {importing ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التقييم' : 'Save Imported Review'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {(data?.reviews || []).map((r) => {
          const isFb = r.source === 'FACEBOOK';
          const productName = r.product
            ? getLocalizedText(r.product.translations, locale, 'name') || r.product.sku
            : r.productId
              ? `Product #${r.productId}`
              : isAr
                ? 'تقييم عام للمتجر'
                : 'General Store Review';
          return (
            <div key={r.id} className="bg-white rounded-2xl p-5 border border-[#C8B79E]/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#0D1B4C]">{r.authorName}</span>
                  <span className="text-xs font-bold text-[#D99B26]">{r.rating} ★</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    r.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : r.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-[#EEE6D9] text-[#0D1B4C]'
                  }`}>
                    {r.status}
                  </span>
                  {isFb ? (
                    <a
                      href={r.sourceUrl || 'https://www.facebook.com/homestat1on/reviews'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1877F2] bg-[#1877F2]/10 px-2.5 py-0.5 rounded-full hover:underline"
                    >
                      <Facebook className="w-3 h-3" />
                      <span>Facebook</span>
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-neutral-600 bg-neutral-100 px-2.5 py-0.5 rounded-full">
                      Storefront
                    </span>
                  )}
                  {r.reviewDate && (
                    <span className="text-[11px] text-neutral-500">{r.reviewDate}</span>
                  )}
                  {r.product?.slug ? (
                    <Link
                      to={`/product/${r.product.slug}`}
                      target="_blank"
                      className="text-xs font-semibold text-[#0D1B4C] bg-[#F8F5EF] border border-[#C8B79E]/50 px-2.5 py-0.5 rounded-full hover:border-[#D99B26] transition-colors"
                    >
                      {productName}
                    </Link>
                  ) : (
                    <span className="text-xs font-semibold text-neutral-600 bg-[#F8F5EF] px-2.5 py-0.5 rounded-full">
                      {productName}
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-700">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleShowOnHome(r.id, Boolean(r.showOnHome))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                    r.showOnHome
                      ? 'bg-[#0D1B4C] text-white border-[#0D1B4C]'
                      : 'bg-white text-neutral-600 border-[#C8B79E]/60 hover:bg-[#F8F5EF]'
                  }`}
                  title={r.showOnHome ? 'Shown on Homepage' : 'Hidden on Homepage'}
                >
                  {r.showOnHome ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{r.showOnHome ? (isAr ? 'بالرئيسية' : 'On Home') : isAr ? 'مخفي' : 'Hidden'}</span>
                </button>
                {r.status !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => moderate(r.id, 'APPROVED')}
                    className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    title="Approve"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                {r.status !== 'REJECTED' && (
                  <button
                    type="button"
                    onClick={() => moderate(r.id, 'REJECTED')}
                    className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                    title="Reject"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(r.id)}
                  className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [savingSeo, setSavingSeo] = useState(false);

  const [zoneId, setZoneId] = useState<number | null>(null);
  const [zoneGov, setZoneGov] = useState('');
  const [zoneFee, setZoneFee] = useState('65');
  const [zoneFreeAbove, setZoneFreeAbove] = useState('3000');
  const [zoneDays, setZoneDays] = useState('2-4 days');
  const [zoneActive, setZoneActive] = useState(true);
  const [savingPaymob, setSavingPaymob] = useState(false);
  const [testingPaymob, setTestingPaymob] = useState(false);
  const [paymobTestStatus, setPaymobTestStatus] = useState<string | null>(null);
  const [paymobApiKeyInput, setPaymobApiKeyInput] = useState('');
  const [paymobSecretKeyInput, setPaymobSecretKeyInput] = useState('');
  const [paymobHmacInput, setPaymobHmacInput] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () =>
      apiFetch<{ settings: Record<string, string>; shippingZones: ShippingZoneItem[] }>('/api/cms'),
  });

  useEffect(() => {
    if (data?.settings) setSettings(data.settings);
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({ type: 'settings', settings }),
      });
      showToast('Store settings saved', 'success');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneGov.trim()) return;
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'shipping_zone',
          ...(zoneId ? { id: zoneId } : {}),
          governorate: zoneGov.trim(),
          baseFee: Number(zoneFee || 0),
          freeAbove: zoneFreeAbove ? Number(zoneFreeAbove) : null,
          etaDays: zoneDays.trim() || null,
          isActive: zoneActive,
        }),
      });
      showToast(locale === 'ar' ? 'تم حفظ سعر الشحن' : 'Shipping rate saved', 'success');
      setZoneId(null);
      setZoneGov('');
      setZoneFee('65');
      setZoneFreeAbove('3000');
      setZoneDays('2-4 days');
      setZoneActive(true);
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save shipping rate', 'error');
    }
  };

  const handleDeleteZone = async (id: number) => {
    try {
      await apiFetch(`/api/cms?shippingZoneId=${id}`, { method: 'DELETE' });
      showToast(locale === 'ar' ? 'تم حذف المنطقة' : 'Shipping location deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'settings',
          settings: {
            home_seo_title_en: settings.home_seo_title_en || '',
            home_seo_title_ar: settings.home_seo_title_ar || '',
            home_seo_description_en: settings.home_seo_description_en || '',
            home_seo_description_ar: settings.home_seo_description_ar || '',
            home_seo_keywords_en: settings.home_seo_keywords_en || '',
            home_seo_keywords_ar: settings.home_seo_keywords_ar || '',
            home_og_image: settings.home_og_image || '',
          },
        }),
      });
      showToast(locale === 'ar' ? 'تم حفظ إعدادات SEO للصفحة الرئيسية' : 'Homepage SEO saved', 'success');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-home'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save SEO failed', 'error');
    } finally {
      setSavingSeo(false);
    }
  };

  const handleSavePaymob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaymob(true);
    try {
      const payload: Record<string, string> = {
        paymob_enabled: settings.paymob_enabled === 'true' ? 'true' : 'false',
        paymob_environment: settings.paymob_environment || settings.paymob_mode || 'test',
        paymob_card_integration_id: settings.paymob_card_integration_id || '',
        paymob_wallet_integration_id: settings.paymob_wallet_integration_id || '',
        paymob_public_key: settings.paymob_public_key || '',
      };
      if (paymobApiKeyInput.trim()) payload.paymob_api_key = paymobApiKeyInput.trim();
      if (paymobSecretKeyInput.trim()) payload.paymob_secret_key = paymobSecretKeyInput.trim();
      if (paymobHmacInput.trim()) payload.paymob_hmac_secret = paymobHmacInput.trim();

      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({ type: 'settings', settings: payload }),
      });
      showToast(
        locale === 'ar' ? 'تم حفظ إعدادات بوابة Paymob' : 'Paymob settings saved',
        'success'
      );
      setPaymobApiKeyInput('');
      setPaymobSecretKeyInput('');
      setPaymobHmacInput('');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save Paymob failed', 'error');
    } finally {
      setSavingPaymob(false);
    }
  };

  const handleTestPaymob = async () => {
    setTestingPaymob(true);
    setPaymobTestStatus(null);
    try {
      const res = await apiFetch<{
        ready: boolean;
        environment: string;
        apiMessage: string;
        missingFields: string[];
      }>('/api/payments/paymob/test', { method: 'POST' });
      const msg = res.missingFields.length
        ? `${res.apiMessage} — Missing: ${res.missingFields.join(', ')}`
        : `${res.apiMessage} (${res.environment.toUpperCase()})`;
      setPaymobTestStatus(msg);
      showToast(res.ready ? 'Paymob configuration ready' : msg, res.ready ? 'success' : 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection test failed';
      setPaymobTestStatus(msg);
      showToast(msg, 'error');
    } finally {
      setTestingPaymob(false);
    }
  };

  const fields: Array<[string, string]> = [
    ['store_name_en', 'Store Name (EN)'],
    ['store_name_ar', 'Store Name (AR)'],
    ['store_email', 'Store Email'],
    ['store_phone', 'Phone Number'],
    ['store_whatsapp', 'WhatsApp Number'],
    ['currency', 'Currency (EGP)'],
    ['default_shipping_fee', 'Default Shipping Fee (EGP)'],
    ['free_shipping_threshold', 'Free Shipping Threshold (EGP)'],
    ['facebook_url', 'Facebook URL'],
    ['instagram_url', 'Instagram URL'],
  ];

  const shippingZones = data?.shippingZones || [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.settings}</h1>
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs font-bold text-neutral-500 mb-1">{label}</label>
              <input
                value={settings[key] || ''}
                onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
              />
            </div>
          ))}
        </div>
        <button type="submit" className="px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm cursor-pointer">
          Save Settings
        </button>
      </form>

      {/* Homepage SEO Settings */}
      <form onSubmit={handleSaveSeo} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5">
        <div>
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'إعدادات SEO للصفحة الرئيسية' : 'Homepage SEO Settings'}
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            {locale === 'ar'
              ? 'تحديث عنوان الصفحة ووصف البحث ووسوم المشاركة تلقائياً في الصفحة الرئيسية.'
              : 'Automatically updates document title, meta description, keywords, and Open Graph tags on the live homepage.'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">SEO Title (EN)</label>
            <input
              value={settings.home_seo_title_en || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_title_en: e.target.value }))}
              placeholder="Home Station | Luxury Bedding & Home Textiles"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">عنوان SEO (AR)</label>
            <input
              dir="rtl"
              value={settings.home_seo_title_ar || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_title_ar: e.target.value }))}
              placeholder="هوم ستيشن | مفروشات السرير الفاخرة والمنسوجات المنزلية"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Meta Description (EN)</label>
            <textarea
              rows={2}
              value={settings.home_seo_description_en || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_description_en: e.target.value }))}
              placeholder="Shop organic cotton bed sheets, luxury quilts, ergonomic pillows..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">وصف الميتا (AR)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={settings.home_seo_description_ar || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_description_ar: e.target.value }))}
              placeholder="تسوق ملايات القطن العضوي، الألحفة الفاخرة، والمخدات الطبية..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Keywords (EN)</label>
            <input
              value={settings.home_seo_keywords_en || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_keywords_en: e.target.value }))}
              placeholder="bed sheets, quilts, pillows, home station, egypt"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">الكلمات المفتاحية (AR)</label>
            <input
              dir="rtl"
              value={settings.home_seo_keywords_ar || ''}
              onChange={(e) => setSettings((p) => ({ ...p, home_seo_keywords_ar: e.target.value }))}
              placeholder="ملايات سرير، ألحفة، مخدات، هوم ستيشن"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
          <div className="sm:col-span-2">
            <MediaPickerField
              label="Open Graph Social Share Image (og:image)"
              value={settings.home_og_image || ''}
              onChange={(url) => setSettings((p) => ({ ...p, home_og_image: url }))}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSeo}
          className="px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
        >
          {savingSeo ? (locale === 'ar' ? 'جاري الحفظ...' : 'Saving...') : locale === 'ar' ? 'حفظ إعدادات SEO' : 'Save Homepage SEO'}
        </button>
      </form>

      {/* Shipping Rates by Location */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">
            {locale === 'ar' ? 'أسعار الشحن حسب المحافظة / المنطقة' : 'Shipping Rates by Location / Governorate'}
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            {locale === 'ar'
              ? 'يتم تطبيق سعر الشحن تلقائياً في صفحة الدفع عند اختيار العميل للمحافظة.'
              : 'Automatically applied at Checkout when the customer selects their governorate/location.'}
          </p>
        </div>

        <form onSubmit={handleSaveZone} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-sm bg-[#F8F5EF] p-4 rounded-2xl border border-[#C8B79E]/40">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {locale === 'ar' ? 'المحافظة / المنطقة *' : 'Location / Governorate *'}
            </label>
            <input
              required
              value={zoneGov}
              onChange={(e) => setZoneGov(e.target.value)}
              placeholder="e.g. Cairo, Alexandria, Giza"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {locale === 'ar' ? 'سعر الشحن (EGP) *' : 'Shipping Fee (EGP) *'}
            </label>
            <input
              required
              type="number"
              min="0"
              value={zoneFee}
              onChange={(e) => setZoneFee(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {locale === 'ar' ? 'شحن مجاني فوق' : 'Free Above (EGP)'}
            </label>
            <input
              type="number"
              min="0"
              value={zoneFreeAbove}
              onChange={(e) => setZoneFreeAbove(e.target.value)}
              placeholder="3000"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              {locale === 'ar' ? 'مدة التوصيل' : 'Est. Delivery'}
            </label>
            <input
              value={zoneDays}
              onChange={(e) => setZoneDays(e.target.value)}
              placeholder="2-4 days"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1B4C] cursor-pointer me-2">
              <input
                type="checkbox"
                checked={zoneActive}
                onChange={(e) => setZoneActive(e.target.checked)}
                className="rounded accent-[#0D1B4C] w-4 h-4"
              />
              <span>{locale === 'ar' ? 'نشط' : 'Active'}</span>
            </label>
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-xl bg-[#0D1B4C] text-white font-bold text-xs cursor-pointer"
            >
              {zoneId ? (locale === 'ar' ? 'تحديث' : 'Update') : (locale === 'ar' ? 'إضافة' : 'Add Rate')}
            </button>
            {zoneId && (
              <button
                type="button"
                onClick={() => {
                  setZoneId(null);
                  setZoneGov('');
                }}
                className="px-3 py-2 rounded-xl border border-[#C8B79E] text-xs font-bold cursor-pointer"
              >
                {locale === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left rtl:text-right border-b border-[#EEE6D9] text-xs text-neutral-500">
                <th className="py-2.5 px-3">Location / Governorate</th>
                <th className="py-2.5 px-3">Shipping Fee</th>
                <th className="py-2.5 px-3">Free Above</th>
                <th className="py-2.5 px-3">Est. Delivery</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE6D9]">
              {shippingZones.map((z) => (
                <tr key={z.id} className="hover:bg-[#F8F5EF]/60">
                  <td className="py-2.5 px-3 font-bold text-[#0D1B4C]">{z.governorate}</td>
                  <td className="py-2.5 px-3 font-semibold">{Number(z.baseFee).toLocaleString()} EGP</td>
                  <td className="py-2.5 px-3 text-neutral-600">
                    {z.freeAbove ? `${Number(z.freeAbove).toLocaleString()} EGP` : 'Default'}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-600">{z.etaDays || '—'}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${z.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'}`}>
                      {z.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-end space-x-2 rtl:space-x-reverse">
                    <button
                      type="button"
                      onClick={() => {
                        setZoneId(z.id);
                        setZoneGov(z.governorate);
                        setZoneFee(String(z.baseFee));
                        setZoneFreeAbove(z.freeAbove ? String(z.freeAbove) : '');
                        setZoneDays(z.etaDays || '');
                        setZoneActive(z.isActive);
                      }}
                      className="text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteZone(z.id)}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {shippingZones.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-neutral-500">
                    No custom shipping locations configured yet. Add a location above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paymob Payment Gateway (Intention API + Unified Checkout) */}
      <form
        onSubmit={handleSavePaymob}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">
              {locale === 'ar'
                ? 'إعدادات الدفع الإلكتروني — Paymob (Intention API)'
                : 'Payment Settings — Paymob (Intention API & Unified Checkout)'}
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Merchant ID: <span className="font-bold text-[#0D1B4C]">894385</span> •{' '}
              Webhook URL:{' '}
              <code className="px-1.5 py-0.5 rounded bg-[#F8F5EF] text-[#0D1B4C] text-[11px]">
                {typeof window !== 'undefined' ? `${window.location.origin}/api/payments/paymob/callback` : '/api/payments/paymob/callback'}
              </code>
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              settings.paymob_ready === 'true'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {settings.paymob_ready === 'true'
              ? locale === 'ar'
                ? 'مفعل وجاهز'
                : 'Active & Ready'
              : locale === 'ar'
                ? 'معطل — يتطلب بيانات التفعيل'
                : 'Inactive — Credentials Required'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Environment Mode</label>
            <select
              value={settings.paymob_environment || settings.paymob_mode || 'test'}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_environment: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            >
              <option value="test">Test / Sandbox</option>
              <option value="live">Live Production</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Card Integration ID *</label>
            <input
              value={settings.paymob_card_integration_id || ''}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_card_integration_id: e.target.value }))}
              placeholder="Online Card Integration ID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">Wallet Integration ID (Optional)</label>
            <input
              value={settings.paymob_wallet_integration_id || ''}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_wallet_integration_id: e.target.value }))}
              placeholder="Mobile Wallet Integration ID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              Public Key * {settings.paymob_has_public_key === 'true' && <span className="text-emerald-700">(Configured)</span>}
            </label>
            <input
              value={settings.paymob_public_key || ''}
              onChange={(e) => setSettings((p) => ({ ...p, paymob_public_key: e.target.value }))}
              placeholder="egy_pk_test_... / egy_pk_live_..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              Secret Key * {settings.paymob_has_secret_key === 'true' && <span className="text-emerald-700">(Configured)</span>}
            </label>
            <input
              type="password"
              value={paymobSecretKeyInput}
              onChange={(e) => setPaymobSecretKeyInput(e.target.value)}
              placeholder={settings.paymob_has_secret_key === 'true' ? '•••••••• (Leave blank to keep)' : 'egy_sk_test_... / egy_sk_live_...'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              HMAC Secret * {settings.paymob_has_hmac === 'true' && <span className="text-emerald-700">(Configured)</span>}
            </label>
            <input
              type="password"
              value={paymobHmacInput}
              onChange={(e) => setPaymobHmacInput(e.target.value)}
              placeholder={settings.paymob_has_hmac === 'true' ? '•••••••• (Leave blank to keep)' : 'Enter Paymob HMAC Secret'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-neutral-500 mb-1">
              API Key (Optional for Token Ping) {settings.paymob_has_api_key === 'true' && <span className="text-emerald-700">(Configured)</span>}
            </label>
            <input
              type="password"
              value={paymobApiKeyInput}
              onChange={(e) => setPaymobApiKeyInput(e.target.value)}
              placeholder={settings.paymob_has_api_key === 'true' ? '•••••••• (Leave blank to keep)' : 'Enter Paymob API Key (Recommended in Vercel Env Vars)'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
            />
          </div>
        </div>

        {paymobTestStatus && (
          <div className="p-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]/50 text-xs font-semibold text-[#0D1B4C]">
            {paymobTestStatus}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.paymob_enabled === 'true'}
              disabled={
                !(settings.paymob_has_secret_key === 'true' || paymobSecretKeyInput.trim()) ||
                !(settings.paymob_has_public_key === 'true' || Boolean(settings.paymob_public_key?.trim())) ||
                !(settings.paymob_has_hmac === 'true' || paymobHmacInput.trim()) ||
                (!settings.paymob_card_integration_id?.trim() && !settings.paymob_wallet_integration_id?.trim())
              }
              onChange={(e) =>
                setSettings((p) => ({ ...p, paymob_enabled: e.target.checked ? 'true' : 'false' }))
              }
              className="rounded accent-[#0D1B4C] w-4 h-4 disabled:opacity-40"
            />
            <span>
              {locale === 'ar'
                ? 'تفعيل Paymob في صفحة الدفع (يتطلب اكتمال بيانات الاعتماد)'
                : 'Enable Paymob on Checkout (Requires complete credentials)'}
            </span>
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={testingPaymob}
              onClick={handleTestPaymob}
              className="px-5 py-3 rounded-xl border border-[#C8B79E] bg-white hover:bg-[#F8F5EF] text-[#0D1B4C] font-bold text-xs cursor-pointer"
            >
              {testingPaymob ? 'Testing...' : 'Test Configuration'}
            </button>
            <button
              type="submit"
              disabled={savingPaymob}
              className="px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              {savingPaymob
                ? locale === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : locale === 'ar'
                  ? 'حفظ إعدادات Paymob'
                  : 'Save Paymob Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
