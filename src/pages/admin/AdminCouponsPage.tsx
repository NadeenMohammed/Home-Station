import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Coupon } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

export function AdminCouponsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('500');
  const [usageLimit, setUsageLimit] = useState('100');

  const { data } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () => apiFetch<{ coupons: Coupon[] }>('/api/coupons'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          isActive: true,
        }),
      });
      showToast('Coupon created', 'success');
      setModalOpen(false);
      setCode('');
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create coupon', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/coupons/${id}`, { method: 'DELETE' });
      showToast('Coupon deleted', 'success');
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.coupons}</h1>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4 text-[#D99B26]" />
          <span>Add Coupon</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">Code</th>
              <th className="py-3.5 px-4 text-start">Discount</th>
              <th className="py-3.5 px-4 text-start">Min Order</th>
              <th className="py-3.5 px-4 text-start">Usage</th>
              <th className="py-3.5 px-4 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {(data?.coupons || []).map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-extrabold text-[#0D1B4C]">{c.code}</td>
                <td className="py-3 px-4 font-semibold">
                  {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `${c.discountValue} ${t.currency}`}
                </td>
                <td className="py-3 px-4">{c.minOrderAmount ? `${c.minOrderAmount} ${t.currency}` : '—'}</td>
                <td className="py-3 px-4">{c.usedCount} / {c.usageLimit ?? '∞'}</td>
                <td className="py-3 px-4 text-end">
                  <button type="button" onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <form onSubmit={handleCreate} className="bg-white rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3">
              <h2 className="font-extrabold text-[#0D1B4C]">New Coupon</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="COUPON CODE" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm uppercase font-bold" />
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED')} className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm">
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (EGP)</option>
            </select>
            <input required type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="Value" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <input type="number" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} placeholder="Min Order Amount" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <input type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Usage Limit" className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm" />
            <button type="submit" className="w-full py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm">
              Create Coupon
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
