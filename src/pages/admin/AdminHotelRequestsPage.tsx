import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Search,
  User,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { HotelManufacturingRequest } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { HotelQuotationManager } from '../../components/admin/HotelQuotationManager';

const REQUEST_STATUSES: Array<{
  value: HotelManufacturingRequest['status'];
  en: string;
  ar: string;
  badge: string;
}> = [
  { value: 'NEW', en: 'New', ar: 'جديد', badge: 'bg-sky-100 text-sky-800' },
  { value: 'UNDER_REVIEW', en: 'Under Review', ar: 'قيد المراجعة', badge: 'bg-amber-100 text-amber-800' },
  { value: 'QUOTATION_SENT', en: 'Quotation Sent', ar: 'تم إرسال العرض', badge: 'bg-indigo-100 text-indigo-800' },
  { value: 'IN_PROGRESS', en: 'In Progress', ar: 'قيد التنفيذ', badge: 'bg-purple-100 text-purple-800' },
  { value: 'COMPLETED', en: 'Completed', ar: 'مكتمل', badge: 'bg-emerald-100 text-emerald-800' },
  { value: 'CANCELLED', en: 'Cancelled', ar: 'ملغي', badge: 'bg-rose-100 text-rose-800' },
];

function parseList(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function AdminHotelRequestsPage() {
  const { locale } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState<HotelManufacturingRequest['status']>('NEW');
  const [internalNotes, setInternalNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-hotel-requests', statusFilter, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      return apiFetch<{ requests: HotelManufacturingRequest[] }>(
        `/api/hotel-requests?${params.toString()}`
      );
    },
  });

  const requests = data?.requests || [];
  const activeRequest =
    selectedId !== null ? requests.find((r) => r.id === selectedId) || null : null;

  useEffect(() => {
    if (activeRequest) {
      setEditStatus(activeRequest.status);
      setInternalNotes(activeRequest.internalNotes || '');
    }
  }, [activeRequest?.id]);

  const openRequestDetails = (reqItem: HotelManufacturingRequest) => {
    setSelectedId(reqItem.id);
    setEditStatus(reqItem.status);
    setInternalNotes(reqItem.internalNotes || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveUpdate = async () => {
    if (!activeRequest) return;
    setSaving(true);
    try {
      await apiFetch(`/api/hotel-requests/${activeRequest.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: editStatus,
          internalNotes,
        }),
      });
      showToast(
        isAr ? 'تم تحديث حالة الطلب بنجاح' : 'Manufacturing request updated',
        'success'
      );
      qc.invalidateQueries({ queryKey: ['admin-hotel-requests'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
            {isAr ? 'طلبات تصنيع الفنادق' : 'Hotel Manufacturing Requests'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            {isAr
              ? 'مراجعة طلبات عروض الأسعار والتصنيع المخصص الواردة من الفنادق والمنتجعات.'
              : 'Review hospitality B2B inquiries, selected textile products, attachments, and quotation statuses.'}
          </p>
        </div>
      </div>

      {/* Filters (shown on list view) */}
      {!activeRequest && (
        <div className="bg-white rounded-2xl p-4 border border-[#C8B79E]/35 shadow-sm flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث برقم الطلب، اسم الفندق، البريد أو الدولة...'
                  : 'Search by request #, hotel name, contact, email, or country...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm font-semibold text-[#0D1B4C]"
          >
            <option value="">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
            {REQUEST_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {isAr ? st.ar : st.en}
              </option>
            ))}
          </select>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-3xl p-10 text-center text-sm text-neutral-500 border border-[#C8B79E]/35">
          {isAr ? 'جاري التحميل...' : 'Loading manufacturing requests...'}
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center text-sm text-neutral-500 border border-[#C8B79E]/35">
          {isAr
            ? 'لا توجد طلبات تصنيع فنادق مطابقة حالياً.'
            : 'No hotel manufacturing requests found.'}
        </div>
      ) : !activeRequest ? (
        /* Full-Width Requests List View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {requests.map((reqItem) => {
            const stMeta = REQUEST_STATUSES.find((s) => s.value === reqItem.status);
            const productsCount = parseList(reqItem.selectedProducts).length;
            return (
              <div
                key={reqItem.id}
                onClick={() => openRequestDetails(reqItem)}
                className="bg-white rounded-2xl p-5 border border-[#C8B79E]/45 hover:border-[#0D1B4C] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#D99B26]">
                      {reqItem.requestNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        stMeta?.badge || 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {isAr ? stMeta?.ar || reqItem.status : stMeta?.en || reqItem.status}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-extrabold text-base text-[#0D1B4C] truncate">
                      {reqItem.hotelName}
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5 truncate">
                      {reqItem.contactPerson} • {reqItem.country}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500 pt-1">
                    <span>{new Date(reqItem.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>
                      {productsCount} {isAr ? 'منتج' : productsCount === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEE6D9] flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500 truncate max-w-[160px]">
                    {reqItem.email}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openRequestDetails(reqItem);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer shrink-0"
                  >
                    <span>{isAr ? 'التفاصيل وعروض الأسعار' : 'Details & Quotations'}</span>
                    {isAr ? (
                      <ArrowLeft className="w-3.5 h-3.5 text-[#D99B26]" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-[#D99B26]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Full-Page Request Details & Quotations View */
        <div className="space-y-6">
          {/* Back Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl px-5 py-3.5 border border-[#C8B79E]/40 shadow-sm">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-xs font-bold text-[#0D1B4C] hover:bg-[#EEE6D9] cursor-pointer"
            >
              {isAr ? (
                <ArrowRight className="w-4 h-4 text-[#D99B26]" />
              ) : (
                <ArrowLeft className="w-4 h-4 text-[#D99B26]" />
              )}
              <span>{isAr ? 'العودة إلى جميع الطلبات' : 'Back to All Requests'}</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-[#D99B26]">
                {activeRequest.requestNumber}
              </span>
              {(() => {
                const stMeta = REQUEST_STATUSES.find((s) => s.value === activeRequest.status);
                return (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      stMeta?.badge || 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {isAr ? stMeta?.ar || activeRequest.status : stMeta?.en || activeRequest.status}
                  </span>
                );
              })()}
            </div>
          </div>

          {/* Full-Width Request Details Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEE6D9] pb-4">
              <div>
                <p className="text-xs font-mono font-bold text-[#D99B26]">
                  {activeRequest.requestNumber}
                </p>
                <h2 className="text-2xl font-extrabold text-[#0D1B4C] mt-0.5">
                  {activeRequest.hotelName}
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  {new Date(activeRequest.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Info Column */}
              <div className="lg:col-span-7 space-y-6">
                {/* Contact Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F8F5EF] p-4 rounded-2xl border border-[#C8B79E]/40">
                  <p className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#D99B26]" />
                    <span className="font-bold">{activeRequest.contactPerson}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#D99B26]" />
                    <span>{activeRequest.country}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#D99B26]" />
                    <a href={`mailto:${activeRequest.email}`} className="underline text-[#0D1B4C]">
                      {activeRequest.email}
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#D99B26]" />
                    <span>{activeRequest.phone}</span>
                  </p>
                  {activeRequest.website && (
                    <p className="sm:col-span-2 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#D99B26]" />
                      <a
                        href={activeRequest.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline text-[#0D1B4C]"
                      >
                        <span>{activeRequest.website}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </p>
                  )}
                </div>

                {/* Selected Categories & Products */}
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                    {isAr ? 'المنتجات والأقسام المطلوبة' : 'Selected Categories & Products'}
                  </h3>
                  {parseList(activeRequest.selectedCategories).length > 0 && (
                    <p className="text-xs text-neutral-600">
                      <span className="font-bold text-[#0D1B4C]">
                        {isAr ? 'الأقسام:' : 'Categories:'}
                      </span>{' '}
                      {parseList(activeRequest.selectedCategories).join(', ')}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {parseList(activeRequest.selectedProducts).map((prod) => (
                      <span
                        key={prod}
                        className="px-3 py-1 rounded-full bg-[#EEE6D9] text-[#0D1B4C] text-xs font-semibold"
                      >
                        {prod}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Specifications */}
                {activeRequest.specifications && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                      {isAr ? 'المواصفات والمتطلبات' : 'Manufacturing Specifications'}
                    </h3>
                    <div className="p-4 rounded-2xl bg-[#F8F5EF] border border-[#EEE6D9] text-sm whitespace-pre-wrap text-[#282522]">
                      {activeRequest.specifications}
                    </div>
                  </div>
                )}

                {/* Attachments */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0D1B4C]">
                    {isAr ? 'المرفقات' : 'Attachments'} ({activeRequest.attachments.length})
                  </h3>
                  {activeRequest.attachments.length === 0 ? (
                    <p className="text-xs text-neutral-500">
                      {isAr ? 'لا توجد مرفقات.' : 'No attachments uploaded.'}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {activeRequest.attachments.map((att) => (
                        <li
                          key={att.id}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]/40 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[#D99B26] shrink-0" />
                            <span className="font-semibold text-[#0D1B4C] truncate">
                              {att.fileName}
                            </span>
                          </div>
                          <a
                            href={att.fileUrl}
                            download={att.fileName}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white font-bold hover:bg-[#091338] shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-[#D99B26]" />
                            <span>{isAr ? 'فتح / تحميل' : 'Open / Download'}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Status & Internal Notes Column */}
              <div className="lg:col-span-5 space-y-4 bg-[#FBF9F5] p-5 rounded-2xl border border-[#C8B79E]/40 h-fit">
                <div>
                  <label className="block text-xs font-bold text-neutral-500 mb-1">
                    {isAr ? 'حالة الطلب' : 'Request Status'}
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as HotelManufacturingRequest['status'])
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm font-bold text-[#0D1B4C]"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {isAr ? st.ar : st.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-500 mb-1">
                    {isAr ? 'ملاحظات داخلية (للإدارة فقط)' : 'Internal Notes (Admin Only)'}
                  </label>
                  <textarea
                    rows={4}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder={
                      isAr
                        ? 'أضف ملاحظات المتابعة أو تفاصيل عرض السعر...'
                        : 'Add follow-up notes or quotation reference...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveUpdate}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338] disabled:opacity-60 cursor-pointer"
                  >
                    {saving
                      ? isAr
                        ? 'جاري الحفظ...'
                        : 'Saving...'
                      : isAr
                        ? 'حفظ التحديثات'
                        : 'Save Updates'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Quotations & Price Quotes Section */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm">
            <HotelQuotationManager inquiry={activeRequest} />
          </div>
        </div>
      )}
    </div>
  );
}
