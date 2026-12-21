import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Paperclip,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch } from '../services/api';

interface CatalogCategory {
  id: string;
  nameEn: string;
  nameAr: string;
  products: Array<{ en: string; ar: string }>;
}

const B2B_CATEGORIES: CatalogCategory[] = [
  {
    id: 'bed-linen',
    nameEn: 'Bed Linen',
    nameAr: 'بياضات السرير',
    products: [
      { en: '100% Cotton Fabric', ar: 'أقمشة قطن 100%' },
      { en: 'Percale Fabric', ar: 'أقمشة بيركال' },
      { en: 'Plain White Cotton', ar: 'قطن أبيض سادة' },
      { en: 'Hotel Bed Sheets', ar: 'ملايات سرير فندقية' },
      { en: 'Duvet Covers', ar: 'أغطية لحاف' },
      { en: 'Pillow Cases', ar: 'أكياس مخدات' },
      { en: 'Pillow Protectors', ar: 'واقيات مخدات' },
      { en: 'Mattress Protectors', ar: 'واقيات مراتب' },
      { en: 'Bed Covers', ar: 'أغطية سرير' },
    ],
  },
  {
    id: 'hotel-towels',
    nameEn: 'Hotel Towels',
    nameAr: 'مناشف الفنادق',
    products: [
      { en: 'Bath Towels', ar: 'مناشف استحمام' },
      { en: 'Hand Towels', ar: 'مناشف يد' },
      { en: 'Face Towels', ar: 'مناشف وجه' },
      { en: 'Bath Mats', ar: 'دواسات حمام' },
      { en: 'Pool Towels', ar: 'مناشف حمامات سباحة' },
    ],
  },
  {
    id: 'hotel-bath-linen',
    nameEn: 'Hotel Bath Linen',
    nameAr: 'بياضات الحمام الفندقية',
    products: [
      { en: 'Bathrobes', ar: 'أرواب استحمام' },
      { en: 'Bath Linen Sets', ar: 'أطقم بياضات الحمام' },
    ],
  },
  {
    id: 'hotel-bedding',
    nameEn: 'Hotel Bedding',
    nameAr: 'مفروشات السرير الفندقية',
    products: [
      { en: 'Duvets', ar: 'ألحفة فندقية' },
      { en: 'Pillows', ar: 'مخدات فندقية' },
      { en: 'Mattress Toppers', ar: 'توبرات مراتب' },
      { en: 'Pillow Fillings', ar: 'حشوات مخدات' },
    ],
  },
  {
    id: 'custom-hotel-products',
    nameEn: 'Custom Hotel Products',
    nameAr: 'منتجات فندقية مخصصة',
    products: [
      { en: 'Custom Hotel Linen', ar: 'مفروشات فندقية مخصصة' },
      { en: 'Custom Textile Manufacturing', ar: 'تصنيع منسوجات مخصص' },
      { en: 'Special Fabric Requirements', ar: 'متطلبات أقمشة خاصة' },
      { en: 'Made-to-Order Products', ar: 'منتجات حسب الطلب' },
    ],
  },
];

const ALLOWED_EXT = new Set(['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'xls', 'xlsx']);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

interface UploadedAttachment {
  fileName: string;
  fileUrl: string;
  mimeType: string | null;
  sizeBytes: number | null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function HotelSolutionsPage() {
  const { locale } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [expandedCategoryIds, setExpandedCategoryIds] = useState<string[]>(
    B2B_CATEGORIES.map((c) => c.id)
  );
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [productVariants, setProductVariants] = useState<Record<string, string[]>>({});

  const [hotelName, setHotelName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [website, setWebsite] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);

  const [dragging, setDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequestNumber, setSubmittedRequestNumber] = useState<string | null>(null);

  const toggleCategoryExpand = (id: string) => {
    setExpandedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleProduct = (productNameEn: string) => {
    setSelectedProducts((prev) => {
      const exists = prev.includes(productNameEn);
      if (exists) {
        return prev.filter((item) => item !== productNameEn);
      }
      setProductVariants((vPrev) =>
        vPrev[productNameEn]?.length ? vPrev : { ...vPrev, [productNameEn]: [''] }
      );
      return [...prev, productNameEn];
    });
  };

  const updateProductCount = (productNameEn: string, nextCountRaw: number) => {
    const nextCount = Math.max(1, Math.min(50, Math.floor(nextCountRaw) || 1));
    setProductVariants((prev) => {
      const current = prev[productNameEn] || [''];
      if (nextCount === current.length) return prev;
      const resized =
        nextCount > current.length
          ? [...current, ...Array(nextCount - current.length).fill('')]
          : current.slice(0, nextCount);
      return { ...prev, [productNameEn]: resized };
    });
  };

  const updateProductDimension = (productNameEn: string, index: number, value: string) => {
    setProductVariants((prev) => {
      const current = [...(prev[productNameEn] || [''])];
      current[index] = value;
      return { ...prev, [productNameEn]: current };
    });
  };

  const selectedCategories = B2B_CATEGORIES.filter((cat) =>
    cat.products.some((p) => selectedProducts.includes(p.en))
  ).map((cat) => cat.nameEn);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadError(null);
    if (attachments.length + files.length > 10) {
      setUploadError(
        isAr ? 'الحد الأقصى 10 ملفات مرفقة لكل طلب.' : 'Maximum 10 attachments allowed per request.'
      );
      return;
    }

    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!ALLOWED_EXT.has(ext)) {
        setUploadError(
          isAr
            ? `صيغة الملف "${file.name}" غير مدعومة. الصيغ المسموحة: PDF, JPG, JPEG, PNG, DOC, DOCX, XLS, XLSX.`
            : `Unsupported file "${file.name}". Allowed: PDF, JPG, JPEG, PNG, DOC, DOCX, XLS, XLSX.`
        );
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(
          isAr
            ? `حجم الملف "${file.name}" يتجاوز 10 ميجابايت.`
            : `File "${file.name}" exceeds the 10MB limit.`
        );
        return;
      }
    }

    setUploadingFiles(true);
    setUploadProgress({ current: 0, total: files.length });

    try {
      const uploaded: UploadedAttachment[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress({ current: i + 1, total: files.length });
        const dataUrl = await readFileAsDataUrl(file);
        const res = await apiFetch<UploadedAttachment>('/api/hotel-requests/upload', {
          method: 'POST',
          body: JSON.stringify({
            dataUrl,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });
        uploaded.push(res);
      }
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setUploadingFiles(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProducts.length === 0 && !specifications.trim()) {
      showToast(
        isAr
          ? 'يرجى اختيار منتج واحد على الأقل أو كتابة المواصفات المطلوبة.'
          : 'Please select at least one product or enter your specifications.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const formattedProducts = selectedProducts.map((prod) => {
        const dimsList = productVariants[prod] || [''];
        const count = dimsList.length;
        const cleaned = dimsList.map((d) => d.trim());
        const hasAnyDim = cleaned.some(Boolean);

        if (count <= 1) {
          return cleaned[0] ? `${prod} — Dimensions: ${cleaned[0]}` : prod;
        }
        if (hasAnyDim) {
          const numbered = cleaned
            .map((d, idx) => `#${idx + 1}: ${d || (isAr ? 'غير محدد' : 'Unspecified')}`)
            .join(' | ');
          return `${prod} (Count: ${count}) — Dimensions: ${numbered}`;
        }
        return `${prod} (Count: ${count})`;
      });

      const res = await apiFetch<{ request: { requestNumber: string } }>('/api/hotel-requests', {
        method: 'POST',
        body: JSON.stringify({
          hotelName: hotelName.trim(),
          contactPerson: contactPerson.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country.trim(),
          website: website.trim() || null,
          selectedCategories,
          selectedProducts: formattedProducts,
          specifications: specifications.trim() || null,
          attachments,
        }),
      });
      setSubmittedRequestNumber(res.request.requestNumber);
      setHotelName('');
      setContactPerson('');
      setEmail('');
      setPhone('');
      setCountry('');
      setWebsite('');
      setSpecifications('');
      setSelectedProducts([]);
      setProductVariants({});
      setAttachments([]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit request', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F6F1] text-[#292929]">
      {/* A. Editorial Corporate Hero */}
      <section className="bg-white border-b border-[#E9E1D4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center space-y-6">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D9A12E]"
          >
            {isAr ? 'توريد وتصنيع قطاع الضيافة' : 'Hospitality Supply & Manufacturing'}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="font-serif text-3xl sm:text-5xl font-bold text-[#101D46] tracking-tight"
          >
            {isAr ? 'مفروشات الفنادق والتصنيع المخصص' : 'Hotel Linen & Custom Manufacturing'}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="text-sm sm:text-base text-[#292929]/75 max-w-2xl mx-auto leading-relaxed"
          >
            {isAr
              ? 'حلول منسوجات فاخرة مصممة خصيصاً لقطاع الضيافة. استكشف أقسام المنتجات لدينا وقدّم متطلبات التصنيع المخصصة مباشرة إلى فريقنا.'
              : 'Premium textile solutions designed for the hospitality industry. Explore our product categories and submit your custom manufacturing requirements directly to our team.'}
          </motion.p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a
              href="#quote-form"
              className="px-7 py-3.5 rounded-xl bg-[#101D46] text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#192b63] transition-colors"
            >
              {isAr ? 'اطلب عرض سعر' : 'Request a Quote'}
            </a>
            <a
              href="#product-categories"
              className="px-7 py-3.5 rounded-xl border border-[#101D46] text-[#101D46] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#F8F6F1] transition-colors"
            >
              {isAr ? 'استكشف منتجاتنا' : 'Explore Our Products'}
            </a>
          </div>
        </div>
      </section>

      {/* B. Unified Product Selection & Request a Quote Form */}
      <section id="quote-form" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-[#E9E1D4] p-7 sm:p-10 shadow-[0_10px_40px_rgba(16,29,70,0.05)] space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E9E1D4] pb-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9A12E]">
                {isAr ? 'كتالوج التوريد الفندقي وطلب عرض الأسعار' : 'Hospitality Catalog & Quotation Inquiry'}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#101D46]">
                {isAr ? 'اختر المنتجات واطلب عرض سعر' : 'Select Products & Request a Quote'}
              </h2>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-[#F8F6F1] border border-[#E9E1D4] text-xs font-semibold text-[#101D46]">
              {selectedProducts.length}{' '}
              {isAr ? 'منتج محدد' : selectedProducts.length === 1 ? 'Product Selected' : 'Products Selected'}
            </span>
          </div>

          {submittedRequestNumber ? (
            <div className="p-8 rounded-2xl bg-[#F8F6F1] border border-[#D9A12E]/50 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D9A12E]">
                {submittedRequestNumber}
              </p>
              <p className="text-base font-medium text-[#101D46] max-w-xl mx-auto leading-relaxed">
                {isAr
                  ? 'شكراً لتواصلك معنا. تم إرسال طلب التصنيع الخاص بك بنجاح. سيقوم فريقنا بمراجعة متطلباتك والتواصل معك قريباً.'
                  : 'Thank you for your inquiry. Your manufacturing request has been successfully submitted. Our team will review your requirements and contact you shortly.'}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRequestNumber(null)}
                className="px-6 py-2.5 rounded-xl bg-[#101D46] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {isAr ? 'إرسال طلب جديد' : 'Submit Another Request'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-7">
              {/* Product Categories Multi-Select inside the unified form */}
              <div id="product-categories" className="space-y-3.5">
                {B2B_CATEGORIES.map((cat) => {
                  const isOpen = expandedCategoryIds.includes(cat.id);
                  const selectedInCat = cat.products.filter((p) => selectedProducts.includes(p.en)).length;
                  return (
                    <div
                      key={cat.id}
                      className="bg-[#F8F6F1]/45 rounded-2xl border border-[#E9E1D4] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleCategoryExpand(cat.id)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start hover:bg-[#F8F6F1] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <h3 className="font-serif text-lg font-bold text-[#101D46]">
                            {isAr ? cat.nameAr : cat.nameEn}
                          </h3>
                          {selectedInCat > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#D9A12E]/15 text-[#101D46] text-[11px] font-bold">
                              {selectedInCat} {isAr ? 'محدد' : 'selected'}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-[#D9A12E] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-3 border-t border-[#E9E1D4]/70 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {cat.products.map((prod) => {
                            const checked = selectedProducts.includes(prod.en);
                            return (
                              <div
                                key={prod.en}
                                className={`rounded-xl border transition-all overflow-hidden ${
                                  checked
                                    ? 'bg-[#101D46] text-white border-[#101D46]'
                                    : 'bg-[#F8F6F1]/60 text-[#292929] border-[#E9E1D4] hover:border-[#D9A12E]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleProduct(prod.en)}
                                  aria-pressed={checked}
                                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-start cursor-pointer"
                                >
                                  <span className="text-sm font-medium">
                                    {isAr ? prod.ar : prod.en}
                                  </span>
                                  <span
                                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                                      checked
                                        ? 'bg-[#D9A12E] border-[#D9A12E] text-[#101D46]'
                                        : 'bg-white border-[#C8B79E]'
                                    }`}
                                  >
                                    {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                  </span>
                                </button>
                                {checked && (() => {
                                  const dimsList = productVariants[prod.en] || [''];
                                  const count = dimsList.length;
                                  return (
                                    <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-white/10">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-semibold text-white/85">
                                          {isAr ? 'العدد:' : 'Count:'}
                                        </span>
                                        <div className="inline-flex items-center rounded-lg bg-white text-[#101D46] overflow-hidden">
                                          <button
                                            type="button"
                                            onClick={() => updateProductCount(prod.en, count - 1)}
                                            disabled={count <= 1}
                                            className="px-2 py-0.5 text-xs font-bold hover:bg-[#F8F6F1] disabled:opacity-40 cursor-pointer"
                                          >
                                            -
                                          </button>
                                          <input
                                            type="number"
                                            min={1}
                                            max={50}
                                            value={count}
                                            onChange={(e) =>
                                              updateProductCount(prod.en, Number(e.target.value))
                                            }
                                            className="w-10 text-center text-xs font-bold py-0.5 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => updateProductCount(prod.en, count + 1)}
                                            disabled={count >= 50}
                                            className="px-2 py-0.5 text-xs font-bold hover:bg-[#F8F6F1] disabled:opacity-40 cursor-pointer"
                                          >
                                            +
                                          </button>
                                        </div>
                                      </div>

                                      <div className="space-y-1.5">
                                        {dimsList.map((dimVal, idx) => (
                                          <div key={idx} className="flex items-center gap-1.5">
                                            {count > 1 && (
                                              <span className="text-[10px] font-bold text-[#D9A12E] w-5 shrink-0">
                                                #{idx + 1}
                                              </span>
                                            )}
                                            <input
                                              type="text"
                                              value={dimVal}
                                              onChange={(e) =>
                                                updateProductDimension(prod.en, idx, e.target.value)
                                              }
                                              placeholder={
                                                count > 1
                                                  ? isAr
                                                    ? `مقاس رقم #${idx + 1}...`
                                                    : `#${idx + 1} Size / Dimensions...`
                                                  : isAr
                                                    ? 'اكتب المقاس المطلوب (اختياري)...'
                                                    : 'Enter dimensions / sizes (optional)...'
                                              }
                                              className="w-full px-3 py-1.5 rounded-lg bg-white text-[#101D46] placeholder:text-neutral-400 text-xs focus:outline-none"
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Hotel Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'اسم الفندق *' : 'Hotel Name *'}
                    </label>
                    <input
                      required
                      value={hotelName}
                      onChange={(e) => setHotelName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'الشخص المسؤول *' : 'Contact Person *'}
                    </label>
                    <input
                      required
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'البريد الإلكتروني *' : 'Email Address *'}
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'الدولة *' : 'Country *'}
                    </label>
                    <input
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-500 mb-1">
                      {isAr ? 'الموقع الإلكتروني (اختياري)' : 'Hotel Website (Optional)'}
                    </label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] focus:outline-none focus:border-[#101D46]"
                    />
                  </div>
              </div>

              {/* Selected Products Summary */}
              {selectedProducts.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#F8F6F1] border border-[#E9E1D4] space-y-2.5">
                  <p className="text-xs font-semibold text-neutral-500">
                    {isAr ? 'الأقسام المختارة:' : 'Selected Categories:'}{' '}
                    <span className="text-[#101D46] font-bold">
                      {selectedCategories.join(' • ')}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProducts.map((prod) => (
                      <button
                        key={prod}
                        type="button"
                        onClick={() => toggleProduct(prod)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101D46] text-white text-xs font-medium cursor-pointer"
                      >
                        <span>{prod}</span>
                        <span className="text-[#D9A12E]">×</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Specifications & File Attachments Side-by-Side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <div className="flex flex-col">
                  <label className="block text-xs font-bold text-neutral-500 mb-1.5">
                    {isAr
                      ? 'المواصفات والمتطلبات الخاصة'
                      : 'Custom Requirements / Specifications'}
                  </label>
                  <textarea
                    rows={5}
                    value={specifications}
                    onChange={(e) => setSpecifications(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتب تفاصيل الأقمشة، التطريز، الألوان، أو أي متطلبات تصنيع خاصة...'
                        : 'Describe fabric compositions, weaves, branding/embroidery details, or custom manufacturing specifications...'
                    }
                    className="w-full flex-1 px-4 py-3 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] text-sm focus:outline-none focus:border-[#101D46]"
                  />
                </div>

                <div className="flex flex-col space-y-2.5">
                  <label className="block text-xs font-bold text-neutral-500">
                    {isAr ? 'المرفقات والمستندات (اختياري)' : 'File Attachments (Optional)'}
                  </label>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      if (e.dataTransfer.files) {
                        processFiles(e.dataTransfer.files);
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex-1 min-h-[132px] rounded-2xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                      dragging
                        ? 'border-[#D9A12E] bg-[#D9A12E]/10'
                        : 'border-[#C8B79E] bg-[#F8F6F1]/70 hover:border-[#101D46]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                      onChange={(e) => e.target.files && processFiles(e.target.files)}
                      className="hidden"
                    />
                    <UploadCloud className="w-7 h-7 text-[#D9A12E] mx-auto mb-1.5" />
                    <p className="text-sm font-bold text-[#101D46]">
                      {isAr
                        ? 'اسحب الملفات وأفلتها هنا أو انقر للاختيار'
                        : 'Drag and drop files here, or click to browse'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      PDF, JPG, JPEG, PNG, DOC, DOCX, XLS, XLSX (Max 10MB)
                    </p>
                  </div>

                  {uploadingFiles && uploadProgress && (
                    <div className="p-3 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] text-xs font-semibold text-[#101D46]">
                      {isAr
                        ? `جاري رفع الملف ${uploadProgress.current} من ${uploadProgress.total}...`
                        : `Uploading file ${uploadProgress.current} of ${uploadProgress.total}...`}
                    </div>
                  )}

                  {uploadError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {uploadError}
                    </div>
                  )}

                  {attachments.length > 0 && (
                    <ul className="space-y-2">
                      {attachments.map((att, idx) => (
                        <li
                          key={`${att.fileName}-${idx}`}
                          className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-[#F8F6F1] border border-[#E9E1D4] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {att.mimeType?.startsWith('image/') ? (
                              <img
                                src={att.fileUrl}
                                alt={att.fileName}
                                className="w-7 h-7 rounded object-cover border border-[#E9E1D4] shrink-0"
                              />
                            ) : (
                              <FileText className="w-4 h-4 text-[#D9A12E] shrink-0" />
                            )}
                            <span className="font-semibold text-[#101D46] truncate">
                              {att.fileName}
                            </span>
                            {att.sizeBytes && (
                              <span className="text-neutral-500 shrink-0">
                                ({formatBytes(att.sizeBytes)})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label={`Remove ${att.fileName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingFiles}
                className="w-full py-4 rounded-xl bg-[#101D46] hover:bg-[#192b63] disabled:opacity-60 text-white font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#D9A12E]" />
                <span>
                  {submitting
                    ? isAr
                      ? 'جاري إرسال الطلب...'
                      : 'Submitting Request...'
                    : isAr
                      ? 'إرسال طلب التصنيع'
                      : 'Submit Manufacturing Request'}
                </span>
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
