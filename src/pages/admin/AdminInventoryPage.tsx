import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

interface InventoryRow {
  id: number;
  quantityOnHand: number;
  lowStockThreshold: number;
  product: { translations: Array<{ locale: string; name: string }> };
  variant: { sku: string; size: string | null; colorNameEn: string | null } | null;
}

interface MovementRow {
  id: number;
  changeAmount: number;
  previousQty: number;
  newQty: number;
  reason: string;
  note: string | null;
  createdAt: string;
  actor: { name: string } | null;
  inventory: {
    variant: { sku: string } | null;
    product: { translations: Array<{ locale: string; name: string }> };
  };
}

export function AdminInventoryPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [adjustQty, setAdjustQty] = useState<Record<number, string>>({});

  const { data } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: () =>
      apiFetch<{ inventories: InventoryRow[]; movements: MovementRow[] }>('/api/inventory'),
  });

  const handleAdjust = async (inventoryId: number) => {
    const val = adjustQty[inventoryId];
    if (val === undefined || val === '') return;
    try {
      await apiFetch('/api/inventory', {
        method: 'POST',
        body: JSON.stringify({
          inventoryId,
          newQuantity: Number(val),
          note: 'Manual stock update from Inventory Dashboard',
        }),
      });
      showToast('Stock updated successfully', 'success');
      qc.invalidateQueries({ queryKey: ['admin-inventory'] });
      qc.invalidateQueries({ queryKey: ['admin-low-stock'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update stock', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.inventory}</h1>

      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'المنتج' : 'Product'}</th>
              <th className="py-3.5 px-4 text-start">SKU</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'الكمية الحالية' : 'Current Stock'}</th>
              <th className="py-3.5 px-4 text-start">{t.orderConfirmation.status}</th>
              <th className="py-3.5 px-4 text-end">{locale === 'ar' ? 'تعديل المخزون' : 'Set Quantity'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {(data?.inventories || []).map((inv) => {
              const name =
                inv.product.translations.find((tr) => tr.locale === locale)?.name || '';
              const isOut = inv.quantityOnHand === 0;
              const isLow = inv.quantityOnHand > 0 && inv.quantityOnHand <= inv.lowStockThreshold;
              return (
                <tr key={inv.id} className="hover:bg-[#F8F5EF]/60">
                  <td className="py-3 px-4 font-bold text-[#0D1B4C]">
                    {name}
                    {inv.variant?.size && (
                      <span className="text-xs font-normal text-neutral-500 block">
                        {inv.variant.size} • {inv.variant.colorNameEn}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{inv.variant?.sku}</td>
                  <td className="py-3 px-4 font-extrabold">{inv.quantityOnHand}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isOut
                          ? 'bg-rose-100 text-rose-700'
                          : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isOut ? 'OUT OF STOCK' : isLow ? 'LOW STOCK' : 'IN STOCK'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-end">
                    <div className="inline-flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={adjustQty[inv.id] ?? String(inv.quantityOnHand)}
                        onChange={(e) =>
                          setAdjustQty((prev) => ({ ...prev, [inv.id]: e.target.value }))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-[#C8B79E] text-xs font-bold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => handleAdjust(inv.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white text-xs font-bold"
                      >
                        Save
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Movement Logs */}
      <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
        <h2 className="font-bold text-base text-[#0D1B4C]">
          {locale === 'ar' ? 'سجل حركات المخزون' : 'Stock Movement Logs'}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#EEE6D9] text-neutral-500">
                <th className="py-2 text-start">SKU</th>
                <th className="py-2 text-start">Change</th>
                <th className="py-2 text-start">New Qty</th>
                <th className="py-2 text-start">Reason</th>
                <th className="py-2 text-start">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEE6D9]">
              {(data?.movements || []).map((m) => (
                <tr key={m.id}>
                  <td className="py-2 font-mono">{m.inventory.variant?.sku}</td>
                  <td className={`py-2 font-bold ${m.changeAmount >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {m.changeAmount > 0 ? `+${m.changeAmount}` : m.changeAmount}
                  </td>
                  <td className="py-2 font-bold">{m.newQty}</td>
                  <td className="py-2">{m.reason} {m.note ? `— ${m.note}` : ''}</td>
                  <td className="py-2 text-neutral-500">{new Date(m.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
