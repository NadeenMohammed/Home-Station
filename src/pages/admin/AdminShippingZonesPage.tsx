import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Search, Trash2, Truck, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

interface ShippingZoneItem {
  id: number;
  nameEn: string;
  nameAr: string;
  governorate: string;
  cities?: string | null;
  baseFee: number | string;
  freeAbove: number | string | null;
  etaDays: string | null;
  isActive: boolean;
}

export function AdminShippingZonesPage() {
  const { locale, t } = useLanguage();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [formOpen, setFormOpen] = useState(false);

  const [zoneId, setZoneId] = useState<number | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [cities, setCities] = useState('');
  const [baseFee, setBaseFee] = useState('0');
  const [freeAbove, setFreeAbove] = useState('');
  const [etaDays, setEtaDays] = useState('2-4 days');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shipping-zones'],
    queryFn: () => apiFetch<{ shippingZones: ShippingZoneItem[] }>('/api/cms'),
  });

  const zones = data?.shippingZones || [];

  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase();
    return zones.filter((z) => {
      if (statusFilter === 'ACTIVE' && !z.isActive) return false;
      if (statusFilter === 'INACTIVE' && z.isActive) return false;
      if (!q) return true;
      return (
        z.governorate.toLowerCase().includes(q) ||
        z.nameEn.toLowerCase().includes(q) ||
        z.nameAr.toLowerCase().includes(q) ||
        (z.cities || '').toLowerCase().includes(q)
      );
    });
  }, [zones, search, statusFilter]);

  const resetForm = () => {
    setZoneId(null);
    setNameEn('');
    setNameAr('');
    setGovernorate('');
    setCities('');
    setBaseFee('0');
    setFreeAbove('');
    setEtaDays('2-4 days');
    setIsActive(true);
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (z: ShippingZoneItem) => {
    setZoneId(z.id);
    setNameEn(z.nameEn || z.governorate);
    setNameAr(z.nameAr || z.governorate);
    setGovernorate(z.governorate);
    setCities(z.cities || '');
    setBaseFee(String(z.baseFee));
    setFreeAbove(z.freeAbove !== null ? String(z.freeAbove) : '');
    setEtaDays(z.etaDays || '');
    setIsActive(z.isActive);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(baseFee);
    if (!governorate.trim() || !Number.isFinite(fee) || fee < 0) {
      showToast(isAr ? 'يرجى إدخال المنطقة وسعر شحن صحيح' : 'Valid governorate and fee >= 0 required', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'shipping_zone',
          ...(zoneId ? { id: zoneId } : {}),
          nameEn: nameEn.trim() || governorate.trim(),
          nameAr: nameAr.trim() || governorate.trim(),
          governorate: governorate.trim(),
          cities: cities.trim() || null,
          baseFee: fee,
          freeAbove: freeAbove.trim() ? Number(freeAbove) : null,
          etaDays: etaDays.trim() || null,
          isActive,
        }),
      });
      showToast(isAr ? 'تم حفظ منطقة الشحن بنجاح' : 'Shipping zone saved', 'success');
      resetForm();
      setFormOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] });
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (z: ShippingZoneItem) => {
    try {
      await apiFetch('/api/cms', {
        method: 'PUT',
        body: JSON.stringify({
          type: 'shipping_zone',
          id: z.id,
          nameEn: z.nameEn,
          nameAr: z.nameAr,
          governorate: z.governorate,
          cities: z.cities || null,
          baseFee: Number(z.baseFee),
          freeAbove: z.freeAbove !== null ? Number(z.freeAbove) : null,
          etaDays: z.etaDays || null,
          isActive: !z.isActive,
        }),
      });
      showToast(!z.isActive ? 'Zone enabled' : 'Zone disabled', 'success');
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Toggle failed', 'error');
    }
  };

  const handleDelete = async (z: ShippingZoneItem) => {
    if (!window.confirm(`Delete shipping zone "${z.governorate}"?`)) return;
    try {
      await apiFetch(`/api/cms?shippingZoneId=${z.id}`, { method: 'DELETE' });
      showToast(isAr ? 'تم حذف المنطقة' : 'Shipping zone deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-shipping-zones'] });
      qc.invalidateQueries({ queryKey: ['cms-checkout'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0D1B4C] flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-[#D99B26]" />
            <span>{isAr ? 'مناطق وأسعار الشحن' : 'Shipping Zones'}</span>
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            {isAr
              ? 'إدارة أسعار الشحن لكل محافظة ومنطقة وربطها مباشرة بصفحة الدفع.'
              : 'Manage delivery areas, cities, and shipping fees synced directly with Checkout.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#D99B26]" />
          <span>{isAr ? 'إضافة منطقة شحن' : 'Add Shipping Zone'}</span>
        </button>
      </div>

      {/* In-screen Add / Edit Shipping Zone Panel */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/45 shadow-sm space-y-4 text-sm"
        >
          <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3">
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">
              {zoneId ? (isAr ? 'تعديل منطقة الشحن' : 'Edit Shipping Zone') : (isAr ? 'منطقة شحن جديدة' : 'New Shipping Zone')}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1.5 rounded-lg hover:bg-[#EEE6D9] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'اسم المنطقة (EN) *' : 'Zone Name (EN) *'}
              </label>
              <input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Greater Cairo"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'اسم المنطقة (AR) *' : 'Zone Name (AR) *'}
              </label>
              <input
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: القاهرة الكبرى"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'المحافظة / الإقليم *' : 'Governorate / Region *'}
              </label>
              <input
                required
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                placeholder="e.g. Cairo, Alexandria, Giza"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'المدن / الأحياء المشمولة (اختياري، مفصولة بفاصلة)' : 'Cities / Districts (Optional, comma-separated)'}
              </label>
              <input
                value={cities}
                onChange={(e) => setCities(e.target.value)}
                placeholder="e.g. Nasr City, Maadi, Zamalek, New Cairo"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? `سعر الشحن (${t.currency}) *` : `Shipping Fee (${t.currency}) *`}
              </label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={baseFee}
                onChange={(e) => setBaseFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] font-bold text-[#0D1B4C]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? `شحن مجاني للطلبات فوق (${t.currency})` : `Free Shipping Above (${t.currency})`}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={freeAbove}
                onChange={(e) => setFreeAbove(e.target.value)}
                placeholder="Optional (uses store default)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-500 mb-1">
                {isAr ? 'مدة التوصيل المتوقعة' : 'Est. Delivery Time'}
              </label>
              <input
                value={etaDays}
                onChange={(e) => setEtaDays(e.target.value)}
                placeholder="2-4 business days"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0D1B4C] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded accent-[#0D1B4C] w-4 h-4"
              />
              <span>{isAr ? 'منطقة نشطة ومتاحة للدفع' : 'Active (Available at Checkout)'}</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[#C8B79E] text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338] disabled:opacity-60 cursor-pointer"
              >
                {saving ? '...' : isAr ? 'حفظ المنطقة' : 'Save Zone'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بالاسم أو المحافظة أو المدينة...' : 'Search zone, governorate, or city...'}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm font-semibold"
        >
          <option value="ALL">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="ACTIVE">{isAr ? 'نشط' : 'Active Only'}</option>
          <option value="INACTIVE">{isAr ? 'غير نشط' : 'Inactive Only'}</option>
        </select>
      </div>

      {/* Zones Table */}
      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">{isAr ? 'المنطقة' : 'Zone'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'المحافظة' : 'Governorate'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'المدن / الأحياء' : 'Cities / Districts'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'سعر الشحن' : 'Shipping Fee'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'الشحن المجاني' : 'Free Above'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'المدة' : 'ETA'}</th>
              <th className="py-3.5 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              <th className="py-3.5 px-4 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-neutral-500">
                  Loading shipping zones...
                </td>
              </tr>
            ) : filteredZones.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-neutral-500">
                  No shipping zones found.
                </td>
              </tr>
            ) : (
              filteredZones.map((z) => (
                <tr key={z.id} className="hover:bg-[#F8F5EF]/60">
                  <td className="py-3 px-4 font-bold text-[#0D1B4C]">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#D99B26] shrink-0" />
                      <span>{isAr ? z.nameAr : z.nameEn}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-semibold">{z.governorate}</td>
                  <td className="py-3 px-4 text-xs text-neutral-600 max-w-[220px] truncate">
                    {z.cities || '—'}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-[#0D1B4C]">
                    {Number(z.baseFee).toLocaleString()} {t.currency}
                  </td>
                  <td className="py-3 px-4 text-neutral-600">
                    {z.freeAbove ? `${Number(z.freeAbove).toLocaleString()} ${t.currency}` : 'Default'}
                  </td>
                  <td className="py-3 px-4 text-xs text-neutral-600">{z.etaDays || '—'}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(z)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        z.isActive
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
                      }`}
                    >
                      {z.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطل' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-end space-x-3 rtl:space-x-reverse">
                    <button
                      type="button"
                      onClick={() => openEdit(z)}
                      className="text-xs font-bold text-[#0D1B4C] hover:text-[#D99B26] cursor-pointer"
                    >
                      {isAr ? 'تعديل' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(z)}
                      className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف' : 'Delete'}</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
