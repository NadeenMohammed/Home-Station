import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Category, Product } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { getLocalizedText } from '../../i18n/translations';
import { useToast } from '../../contexts/ToastContext';
import { GalleryPickerField, MediaPickerField } from '../../components/admin/MediaPickerField';

interface VariantRow {
  id?: number;
  sku: string;
  size: string;
  colorNameEn: string;
  colorNameAr: string;
  colorHex: string;
  price: string;
  salePrice: string;
  imageUrl: string;
  stockQuantity: string;
  isDefault: boolean;
}

export function AdminProductEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState(`HS-${Date.now().toString().slice(-5)}`);
  const [barcode, setBarcode] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [regularPrice, setRegularPrice] = useState('1500');
  const [salePrice, setSalePrice] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);

  const [shortDescEn, setShortDescEn] = useState('');
  const [shortDescAr, setShortDescAr] = useState('');
  const [fullDescEn, setFullDescEn] = useState('');
  const [fullDescAr, setFullDescAr] = useState('');
  const [seoTitleEn, setSeoTitleEn] = useState('');
  const [seoTitleAr, setSeoTitleAr] = useState('');

  // Separate Featured Image & Product Gallery
  const [featuredImage, setFeaturedImage] = useState('/images/products/bedsheet-set.jpg');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');

  const [variants, setVariants] = useState<VariantRow[]>([
    {
      sku: `HS-${Date.now().toString().slice(-5)}-V1`,
      size: 'King (200x200)',
      colorNameEn: 'Warm Ivory',
      colorNameAr: 'عاجي دافئ',
      colorHex: '#F8F5EF',
      price: '1500',
      salePrice: '',
      imageUrl: '',
      stockQuantity: '15',
      isDefault: true,
    },
  ]);

  const [saving, setSaving] = useState(false);

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories?includeInactive=true'),
  });

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin-product-detail', id],
    queryFn: () => apiFetch<{ product: Product }>(`/api/products/${id}`),
    enabled: !isNew,
  });

  useEffect(() => {
    if (isNew && catData?.categories?.[0]?.id && categoryId === 1) {
      setCategoryId(catData.categories[0].id);
    }
  }, [isNew, catData, categoryId]);

  useEffect(() => {
    const p = prodData?.product;
    if (!p) return;

    setNameEn(getLocalizedText(p.translations, 'en', 'name'));
    setNameAr(getLocalizedText(p.translations, 'ar', 'name'));
    setSlug(p.slug);
    setSku(p.sku);
    setBarcode(p.barcode || '');
    setCategoryId(p.categoryId);
    setSubcategoryId(p.subcategoryId ? String(p.subcategoryId) : '');
    setRegularPrice(String(p.regularPrice));
    setSalePrice(p.salePrice ? String(p.salePrice) : '');
    setLowStockThreshold(String(p.lowStockThreshold ?? 5));
    setStatus(p.status);
    setIsFeatured(p.isFeatured);
    setIsBestSeller(p.isBestSeller);
    setIsNewArrival(p.isNewArrival);
    setVideoUrl(p.videoUrl || '');

    setShortDescEn(getLocalizedText(p.translations, 'en', 'shortDescription'));
    setShortDescAr(getLocalizedText(p.translations, 'ar', 'shortDescription'));
    setFullDescEn(getLocalizedText(p.translations, 'en', 'fullDescription'));
    setFullDescAr(getLocalizedText(p.translations, 'ar', 'fullDescription'));
    setSeoTitleEn(p.translations.find((tr) => tr.locale === 'en')?.seoTitle || '');
    setSeoTitleAr(p.translations.find((tr) => tr.locale === 'ar')?.seoTitle || '');

    const feat = p.images?.find((img) => img.isFeatured) || p.images?.[0];
    setFeaturedImage(feat?.url || '/images/products/bedsheet-set.jpg');
    const gal = (p.images || [])
      .filter((img) => !img.isFeatured && img.id !== feat?.id)
      .map((img) => img.url);
    setGalleryImages(gal);

    if (p.variants?.length) {
      setVariants(
        p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          size: v.size || '',
          colorNameEn: v.colorNameEn || '',
          colorNameAr: v.colorNameAr || '',
          colorHex: v.colorHex || '#F8F5EF',
          price: String(v.price),
          salePrice: v.salePrice ? String(v.salePrice) : '',
          imageUrl: v.imageUrl || '',
          stockQuantity: String(v.stockQuantity),
          isDefault: v.isDefault,
        }))
      );
    }
  }, [prodData]);

  const categories = catData?.categories || [];
  const selectedCategory = categories.find((c) => c.id === Number(categoryId));
  const subcategories = selectedCategory?.children || [];

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        sku: `${sku}-V${prev.length + 1}`,
        size: 'Queen (160x200)',
        colorNameEn: 'Soft Beige',
        colorNameAr: 'بيج ناعم',
        colorHex: '#C8B79E',
        price: regularPrice || '1500',
        salePrice: salePrice || '',
        imageUrl: '',
        stockQuantity: '10',
        isDefault: false,
      },
    ]);
  };

  const updateVariant = (idx: number, field: keyof VariantRow, value: string | boolean) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (field === 'isDefault' && value === true) {
          return { ...v, isDefault: i === idx };
        }
        return i === idx ? { ...v, [field]: value } : v;
      })
    );
  };

  const removeVariant = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (let idx = 0; idx < variants.length; idx++) {
      const v = variants[idx];
      const vPrice = Number(v.price);
      const vSale = v.salePrice ? Number(v.salePrice) : null;
      if (!v.sku.trim() || !Number.isFinite(vPrice) || vPrice <= 0) {
        showToast(
          locale === 'ar'
            ? `يرجى إدخال SKU وسعر صحيح للمتغير رقم ${idx + 1}`
            : `Variant #${idx + 1} requires a valid SKU and Regular Price > 0`,
          'error'
        );
        return;
      }
      if (vSale !== null && (!Number.isFinite(vSale) || vSale <= 0 || vSale >= vPrice)) {
        showToast(
          locale === 'ar'
            ? `سعر التخفيض للمتغير رقم ${idx + 1} يجب أن يكون أقل من السعر الأساسي`
            : `Variant #${idx + 1} Sale Price must be greater than 0 and less than Regular Price`,
          'error'
        );
        return;
      }
    }
    setSaving(true);
    try {
      const combinedImages = [
        { url: featuredImage, sortOrder: 0, isFeatured: true },
        ...galleryImages.map((url, idx) => ({
          url,
          sortOrder: idx + 1,
          isFeatured: false,
        })),
      ];

      const payload = {
        slug: slug || nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sku,
        barcode: barcode || null,
        categoryId: Number(categoryId),
        subcategoryId: subcategoryId ? Number(subcategoryId) : null,
        regularPrice: Number(regularPrice),
        salePrice: salePrice ? Number(salePrice) : null,
        videoUrl: videoUrl || null,
        status,
        isFeatured,
        isBestSeller,
        isNewArrival,
        lowStockThreshold: Number(lowStockThreshold || 5),
        nameEn,
        nameAr,
        shortDescriptionEn: shortDescEn,
        shortDescriptionAr: shortDescAr,
        fullDescriptionEn: fullDescEn,
        fullDescriptionAr: fullDescAr,
        seoTitleEn: seoTitleEn || nameEn,
        seoTitleAr: seoTitleAr || nameAr,
        images: combinedImages,
        variants: variants.map((v, idx) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku,
          size: v.size || null,
          colorNameEn: v.colorNameEn || null,
          colorNameAr: v.colorNameAr || null,
          colorHex: v.colorHex || null,
          price: Number(v.price),
          salePrice: v.salePrice ? Number(v.salePrice) : null,
          imageUrl: v.imageUrl || null,
          stockQuantity: Number(v.stockQuantity || 0),
          isDefault: v.isDefault || idx === 0,
        })),
      };

      if (isNew) {
        await apiFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) });
        showToast(locale === 'ar' ? 'تم إنشاء المنتج بنجاح' : 'Product created successfully', 'success');
      } else {
        await apiFetch(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast(locale === 'ar' ? 'تم تحديث المنتج بنجاح' : 'Product updated successfully', 'success');
      }

      qc.invalidateQueries({ queryKey: ['admin-products'] });
      navigate('/admin/products');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!isNew && isLoading) {
    return (
      <div className="p-10 text-center text-sm text-neutral-500">Loading product details...</div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/products"
            className="p-2.5 rounded-xl bg-white border border-[#C8B79E]/60 text-[#0D1B4C] hover:bg-[#EEE6D9]"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
              {isNew
                ? locale === 'ar'
                  ? 'إضافة منتج جديد'
                  : 'Add New Product'
                : locale === 'ar'
                  ? 'تعديل وتفاصيل المنتج'
                  : 'Edit Product Details'}
            </h1>
            {!isNew && <p className="text-xs text-neutral-500">SKU: {sku} • /{slug}</p>}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white text-sm font-bold shadow-md cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#D99B26]" />
          <span>{saving ? 'Saving...' : locale === 'ar' ? 'حفظ التغييرات' : 'Save Product'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Main Info + Bilingual Descriptions + Variants */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Bilingual Info */}
          <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
            <h2 className="font-bold text-base text-[#0D1B4C]">
              {locale === 'ar' ? 'البيانات الأساسية (عربي / إنجليزي)' : 'Basic Information (EN / AR)'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Product Name (EN) *</label>
                <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">اسم المنتج (AR) *</label>
                <input required dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Short Description (EN)</label>
                <textarea rows={2} value={shortDescEn} onChange={(e) => setShortDescEn(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">وصف مختصر (AR)</label>
                <textarea rows={2} dir="rtl" value={shortDescAr} onChange={(e) => setShortDescAr(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Full Description (EN)</label>
                <textarea rows={4} value={fullDescEn} onChange={(e) => setFullDescEn(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">الوصف الكامل (AR)</label>
                <textarea rows={4} dir="rtl" value={fullDescAr} onChange={(e) => setFullDescAr(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
              </div>
            </div>
          </div>

          {/* Media: Separate Featured Image & Product Gallery */}
          <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-5">
            <h2 className="font-bold text-base text-[#0D1B4C]">
              {locale === 'ar' ? 'الصور ومعرض المنتج' : 'Product Media & Gallery'}
            </h2>

            <MediaPickerField
              label={
                locale === 'ar'
                  ? 'الصورة الرئيسية (Featured Image) — تظهر افتراضياً على كارت المنتج'
                  : 'Featured Image — Shown by default on the Product Card'
              }
              value={featuredImage}
              onChange={setFeaturedImage}
            />

            <GalleryPickerField
              label={
                locale === 'ar'
                  ? 'معرض صور المنتج (Product Gallery) — أول صورة في المعرض تظهر عند التمرير بالماوس على الكارت'
                  : 'Product Gallery — First gallery image is shown when hovering on the Product Card'
              }
              urls={galleryImages}
              onChange={setGalleryImages}
            />

            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Product Video URL (Optional)</label>
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
              />
            </div>
          </div>

          {/* Variants */}
          <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-[#0D1B4C]">
                {locale === 'ar' ? 'المقاسات والألوان (Variants)' : 'Product Variations (Sizes & Colors)'}
              </h2>
              <button
                type="button"
                onClick={addVariant}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEE6D9] hover:bg-[#D99B26] text-[#0D1B4C] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Variant</span>
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/50 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Variant SKU *</label>
                    <input required value={v.sku} onChange={(e) => updateVariant(idx, 'sku', e.target.value)} placeholder="Variant SKU" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Size</label>
                    <input value={v.size} onChange={(e) => updateVariant(idx, 'size', e.target.value)} placeholder="e.g. King, Queen" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Color (EN)</label>
                    <input value={v.colorNameEn} onChange={(e) => updateVariant(idx, 'colorNameEn', e.target.value)} placeholder="Color EN" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">اللون (AR)</label>
                    <input value={v.colorNameAr} onChange={(e) => updateVariant(idx, 'colorNameAr', e.target.value)} placeholder="اللون AR" dir="rtl" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Regular Price (EGP) *</label>
                    <input required type="number" min="1" step="0.01" value={v.price} onChange={(e) => updateVariant(idx, 'price', e.target.value)} placeholder="Price (EGP)" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E] font-bold text-[#0D1B4C]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Sale Price (EGP)</label>
                    <input type="number" min="0" step="0.01" value={v.salePrice} onChange={(e) => updateVariant(idx, 'salePrice', e.target.value)} placeholder="Optional" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 mb-1">Stock Qty *</label>
                    <input required type="number" min="0" value={v.stockQuantity} onChange={(e) => updateVariant(idx, 'stockQuantity', e.target.value)} placeholder="Stock Qty" className="w-full px-3 py-2 rounded-xl bg-white border border-[#C8B79E]" />
                  </div>
                  <div className="flex items-end justify-between gap-2 pb-1.5">
                    <label className="flex items-center gap-1.5 font-semibold">
                      <input type="radio" name="defaultVar" checked={v.isDefault} onChange={() => updateVariant(idx, 'isDefault', true)} />
                      Default
                    </label>
                    {variants.length > 1 && (
                      <button type="button" onClick={() => removeVariant(idx)} className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#C8B79E]/30">
                    <MediaPickerField
                      label={locale === 'ar' ? 'صورة هذا الاختيار (تظهر عند اختياره)' : 'Variant Image (switches gallery on selection)'}
                      value={v.imageUrl}
                      onChange={(url) => updateVariant(idx, 'imageUrl', url)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Pricing, Category, Visibility, SEO */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4 text-sm">
            <h2 className="font-bold text-base text-[#0D1B4C]">
              {locale === 'ar' ? 'التسعير والحالة' : 'Pricing & Status'}
            </h2>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as 'PUBLISHED' | 'DRAFT')} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] font-semibold">
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Regular Price ({t.currency}) *</label>
              <input required type="number" value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Sale Price ({t.currency})</label>
              <input type="number" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Main SKU *</label>
              <input required value={sku} onChange={(e) => setSku(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">URL Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated" className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Low Stock Alert Threshold</label>
              <input type="number" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4 text-sm">
            <h2 className="font-bold text-base text-[#0D1B4C]">
              {locale === 'ar' ? 'الأقسام والظهور' : 'Organization & Visibility'}
            </h2>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  setSubcategoryId('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getLocalizedText(c.translations, locale, 'name')}
                  </option>
                ))}
              </select>
            </div>

            {subcategories.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Subcategory</label>
                <select
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
                >
                  <option value="">None</option>
                  {subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {getLocalizedText(sub.translations, locale, 'name')}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 pt-2 text-xs font-semibold">
              <label className="flex items-center gap-2"><input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Featured Product</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} /> Best Seller</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} /> New Arrival</label>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
