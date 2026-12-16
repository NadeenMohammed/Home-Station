import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { HotelPartner } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { MediaPickerField } from '../../components/admin/MediaPickerField';

export function AdminHotelPartnersPage() {
  const { locale } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-hotel-partners'],
    queryFn: () => apiFetch<{ partners: HotelPartner[] }>('/api/hotel-partners?all=true'),
  });

  const partners = data?.partners || [];

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q)
    );
  }, [partners, search]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setImageUrl('');
    setLocation('');
    setDescription('');
    setWebsiteUrl('');
    setDisplayOrder(String(partners.length));
    setIsActive(true);
  };

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-hotel-partners'] });
    qc.invalidateQueries({ queryKey: ['hotel-partners-public'] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast(isAr ? 'يرجى إدخال اسم الشريك' : 'Partner name is required', 'error');
      return;
    }
    if (websiteUrl.trim() && !/^https?:\/\//i.test(websiteUrl.trim())) {
      showToast(
        isAr ? 'رابط الموقع يجب أن يبدأ بـ http:// أو https://' : 'Website URL must start with http:// or https://',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        imageUrl: imageUrl.trim(),
        location: location.trim() || null,
        description: description.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        displayOrder: Number(displayOrder || 0),
        isActive,
      };

      if (editingId) {
        await apiFetch(`/api/hotel-partners/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(isAr ? 'تم تحديث بيانات الشريك بنجاح' : 'Hotel partner updated', 'success');
      } else {
        await apiFetch('/api/hotel-partners', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(isAr ? 'تمت إضافة الشريك بنجاح' : 'Hotel partner added', 'success');
      }
      resetForm();
      invalidateAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p: HotelPartner) => {
    setEditingId(p.id);
    setName(p.name);
    setImageUrl(p.imageUrl);
    setLocation(p.location || '');
    setDescription(p.description || '');
    setWebsiteUrl(p.websiteUrl || '');
    setDisplayOrder(String(p.displayOrder));
    setIsActive(p.isActive);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActive = async (p: HotelPartner) => {
    try {
      await apiFetch(`/api/hotel-partners/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      showToast(
        !p.isActive
          ? isAr
            ? 'تم تفعيل الشريك'
            : 'Partner activated'
          : isAr
            ? 'تم إخفاء الشريك'
            : 'Partner deactivated',
        'success'
      );
      invalidateAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleMoveOrder = async (p: HotelPartner, delta: number) => {
    const nextOrder = Math.max(0, p.displayOrder + delta);
    try {
      await apiFetch(`/api/hotel-partners/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ displayOrder: nextOrder }),
      });
      invalidateAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reorder failed', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/hotel-partners/${id}`, { method: 'DELETE' });
      showToast(isAr ? 'تم حذف الشريك' : 'Hotel partner deleted', 'success');
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      invalidateAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
            {isAr ? 'شركاؤنا من الفنادق' : 'Hotel Partners'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            {isAr
              ? 'إدارة الفنادق والمنتجعات وشركاء الضيافة المعروضين في صفحة شركاؤنا.'
              : 'Manage hotels, resorts, and hospitality partners featured on the public Hotel Partners page.'}
          </p>
        </div>

        <Link
          to="/hotel-partners"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#F8F5EF] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#D99B26]" />
          <span>{isAr ? 'معاينة الصفحة العامة' : 'View Public Page'}</span>
        </Link>
      </div>

      {/* Add / Edit Hotel Partner Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-6"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EEE6D9] pb-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#D99B26]" />
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">
              {editingId
                ? isAr
                  ? 'تعديل بيانات شريك الفندق'
                  : 'Edit Hotel Partner'
                : isAr
                  ? 'إضافة شريك فندق جديد'
                  : 'Add New Hotel Partner'}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-neutral-500 hover:text-[#0D1B4C] cursor-pointer"
            >
              {isAr ? 'إلغاء التعديل' : 'Cancel Edit'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'اسم الفندق / المكان *' : 'Partner Name *'}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAr ? 'مثال: منتجع الساحل الفاخر' : 'Hotel or Resort Name'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'المدينة / الموقع (اختياري)' : 'City / Location (Optional)'}
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={isAr ? 'مثال: القاهرة، مصر' : 'e.g. Cairo, Egypt'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'الموقع الرسمي (اختياري)' : 'Official Website URL (Optional)'}
              </label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'ترتيب العرض' : 'Display Order'}
              </label>
              <input
                type="number"
                min="0"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'وصف مختصر (اختياري)' : 'Short Description (Optional)'}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isAr
                    ? 'نبذة قصيرة عن الشراكة أو تجهيزات الضيافة...'
                    : 'Brief overview of the hospitality partnership...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>

            <div className="sm:col-span-2">
              <MediaPickerField
                label={isAr ? 'الصورة الرئيسية (JPG / PNG / WebP عالية الدقة)' : 'Main Image (High-Resolution JPG / PNG / WebP)'}
                value={imageUrl}
                onChange={setImageUrl}
              />
            </div>

            <div className="sm:col-span-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded accent-[#0D1B4C] w-4 h-4"
                />
                <span>
                  {isAr ? 'نشط (يظهر في الصفحة العامة)' : 'Active (Visible on public Hotel Partners page)'}
                </span>
              </label>
            </div>
          </div>

          {/* Live High-Res Preview Card */}
          <div className="lg:col-span-4 bg-[#F8F5EF] rounded-2xl p-4 border border-[#C8B79E]/40 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D1B4C]">
              {isAr ? 'معاينة البطاقة' : 'Card Preview'}
            </p>
            <div className="bg-white rounded-2xl overflow-hidden border border-[#E9E1D4] shadow-sm">
              <div className="aspect-[16/10] bg-[#EEE6D9] flex items-center justify-center overflow-hidden">
                {imageUrl ? (
                  <img src={imageUrl} alt={name || 'Preview'} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-neutral-400">
                    {isAr ? 'ارفع صورة للمعاينة' : 'Upload an image to preview'}
                  </span>
                )}
              </div>
              <div className="p-4 space-y-1.5">
                <p className="font-serif text-base font-bold text-[#101D46] truncate">
                  {name || (isAr ? 'اسم الفندق' : 'Partner Name')}
                </p>
                {location && (
                  <p className="text-xs text-neutral-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#D9A12E]" />
                    <span>{location}</span>
                  </p>
                )}
                {description && (
                  <p className="text-xs text-neutral-600 line-clamp-2">{description}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#EEE6D9]">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 rounded-xl border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#F8F5EF] cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338] disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D99B26]" />
            <span>
              {saving
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : editingId
                  ? isAr
                    ? 'تحديث الشريك'
                    : 'Update Partner'
                  : isAr
                    ? 'حفظ الشريك'
                    : 'Save Partner'}
            </span>
          </button>
        </div>
      </form>

      {/* Partners Management List */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">
            {isAr ? 'قائمة الشركاء' : 'All Partners'} ({partners.length})
          </h2>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث باسم الشريك أو المدينة...' : 'Search partners by name...'}
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-sm text-neutral-500">
            {isAr ? 'جاري التحميل...' : 'Loading partners...'}
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-500 bg-[#F8F5EF] rounded-2xl border border-dashed border-[#C8B79E]">
            {search
              ? isAr
                ? 'لا توجد نتائج مطابقة للبحث.'
                : 'No partners match your search.'
              : isAr
                ? 'لم تتم إضافة أي شركاء بعد. استخدم النموذج أعلاه لإضافة أول شريك.'
                : 'No hotel partners added yet. Use the form above to add your first partner.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredPartners.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[#E9E1D4] bg-[#F8F5EF]/50 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#EEE6D9] overflow-hidden flex items-center justify-center">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-[#101D46]/45">
                      <Building2 className="w-8 h-8 stroke-[1.4]" />
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {isAr ? 'يتطلب رفع صورة' : 'Needs Image Upload'}
                      </span>
                    </div>
                  )}
                  <span
                    className={`absolute top-3 start-3 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      p.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {p.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'غير نشط' : 'Inactive'}
                  </span>
                  <span className="absolute top-3 end-3 px-2.5 py-1 rounded-full bg-[#101D46]/85 text-white text-[11px] font-bold">
                    #{p.displayOrder}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="font-serif text-base font-bold text-[#101D46]">{p.name}</h3>
                    {p.location && (
                      <p className="text-xs text-neutral-600 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D9A12E] shrink-0" />
                        <span>{p.location}</span>
                      </p>
                    )}
                    {p.description && (
                      <p className="text-xs text-neutral-500 line-clamp-2">{p.description}</p>
                    )}
                    {p.websiteUrl && (
                      <a
                        href={p.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D99B26] hover:underline"
                      >
                        <Globe className="w-3 h-3" />
                        <span className="truncate max-w-[200px]">{p.websiteUrl}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E9E1D4]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(p, -1)}
                        disabled={p.displayOrder <= 0}
                        className="p-1.5 rounded-lg bg-white border border-[#C8B79E]/60 text-[#0D1B4C] hover:bg-[#EEE6D9] disabled:opacity-40 cursor-pointer"
                        title="Move up (decrease order)"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(p, 1)}
                        className="p-1.5 rounded-lg bg-white border border-[#C8B79E]/60 text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
                        title="Move down (increase order)"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(p)}
                        className="p-1.5 rounded-lg bg-white border border-[#C8B79E]/60 text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
                        title={p.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {p.isActive ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-emerald-700" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#C8B79E]/60 text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>

                      {confirmDeleteId === p.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            {isAr ? 'تأكيد' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg bg-white border border-[#C8B79E] text-xs font-bold cursor-pointer"
                          >
                            {isAr ? 'لا' : 'No'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title={isAr ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
