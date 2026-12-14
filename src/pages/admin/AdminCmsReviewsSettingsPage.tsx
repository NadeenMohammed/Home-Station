import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Banner, Review } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { MediaPickerField } from '../../components/admin/MediaPickerField';

export function AdminContentPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [placement, setPlacement] = useState('HERO');
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/hero-bedroom.jpg');
  const [ctaLink, setCtaLink] = useState('/shop');

  const { data } = useQuery({
    queryKey: ['admin-cms'],
    queryFn: () => apiFetch<{ banners: Banner[] }>('/api/cms'),
  });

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
    </div>
  );
}

export function AdminReviewsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => apiFetch<{ reviews: Review[] }>('/api/reviews'),
  });

  const moderate = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch('/api/reviews', { method: 'PATCH', body: JSON.stringify({ id, status }) });
    showToast(`Review ${status.toLowerCase()}`, 'success');
    qc.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const remove = async (id: number) => {
    await apiFetch(`/api/reviews?id=${id}`, { method: 'DELETE' });
    showToast('Review deleted', 'success');
    qc.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.reviews}</h1>
      <div className="space-y-3">
        {(data?.reviews || []).map((r) => (
          <div key={r.id} className="bg-white rounded-2xl p-5 border border-[#C8B79E]/35 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#0D1B4C]">{r.authorName}</span>
                <span className="text-xs font-bold text-[#D99B26]">{r.rating} ★</span>
                <span className="px-2 py-0.5 rounded-full bg-[#EEE6D9] text-[10px] font-bold">{r.status}</span>
              </div>
              <p className="text-sm text-neutral-700">{r.comment}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => moderate(r.id, 'APPROVED')} className="p-2 rounded-lg bg-emerald-50 text-emerald-700"><Check className="w-4 h-4" /></button>
              <button type="button" onClick={() => moderate(r.id, 'REJECTED')} className="p-2 rounded-lg bg-amber-50 text-amber-700"><X className="w-4 h-4" /></button>
              <button type="button" onClick={() => remove(r.id)} className="p-2 rounded-lg bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [settings, setSettings] = useState<Record<string, string>>({});

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings: Record<string, string> }>('/api/cms'),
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
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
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

  return (
    <div className="space-y-6">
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
        <button type="submit" className="px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm">
          Save Settings
        </button>
      </form>
    </div>
  );
}
