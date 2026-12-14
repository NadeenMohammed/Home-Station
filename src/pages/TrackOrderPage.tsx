import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

export function TrackOrderPage() {
  const { locale, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [orderNum, setOrderNum] = useState(searchParams.get('order') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNum.trim()) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(orderNum.trim())}`);
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-[#0D1B4C]">{t.nav.trackOrder}</h1>
        <p className="text-sm text-neutral-600">
          {locale === 'ar'
            ? 'أدخل رقم طلبك لمتابعة حالة التجهيز والشحن.'
            : 'Enter your Home Station order number (e.g. HS-2026-1001) to view live status.'}
        </p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-3">
        <input
          type="text"
          value={orderNum}
          onChange={(e) => setOrderNum(e.target.value)}
          placeholder="HS-2026-1001"
          className="flex-1 px-4 py-3.5 rounded-xl bg-white border border-[#C8B79E] text-sm font-semibold"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3.5 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-[#091338]"
        >
          <PackageSearch className="w-4 h-4 text-[#D99B26]" />
          <span>{locale === 'ar' ? 'تتبع' : 'Track'}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 text-sm font-medium border border-rose-200">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/40 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEE6D9] pb-4">
            <div>
              <p className="text-xs text-neutral-500">{t.orderConfirmation.orderNumber}</p>
              <p className="text-xl font-extrabold text-[#0D1B4C]">{order.orderNumber}</p>
            </div>
            <span className="px-4 py-1.5 rounded-full bg-[#0D1B4C] text-[#D99B26] text-xs font-bold">
              {order.status}
            </span>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-sm text-[#0D1B4C]">
              {locale === 'ar' ? 'سجل حالة الطلب' : 'Status Timeline'}
            </h3>
            {order.statusHistory?.map((h) => (
              <div key={h.id} className="flex items-start gap-3 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-[#0D1B4C]">{h.toStatus}</p>
                  {h.note && <p className="text-xs text-neutral-600">{h.note}</p>}
                  <p className="text-[11px] text-neutral-400">
                    {new Date(h.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
