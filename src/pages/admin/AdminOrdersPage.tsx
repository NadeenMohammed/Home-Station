import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, MessageCircle, Printer, X } from 'lucide-react';
import { apiFetch } from '../../services/api';
import type { Order } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export function AdminOrdersPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState('CONFIRMED');
  const [internalNotes, setInternalNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', statusFilter, search],
    queryFn: () =>
      apiFetch<{ orders: Order[] }>(
        `/api/orders?status=${statusFilter}&search=${encodeURIComponent(search)}&limit=50`
      ),
  });

  const orders = data?.orders || [];

  const handleStatusSave = async () => {
    if (!selectedOrder) return;
    try {
      await apiFetch(`/api/orders/${selectedOrder.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, internalNotes }),
      });
      showToast('Order status updated', 'success');
      setSelectedOrder(null);
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const exportCsv = () => {
    const header = ['OrderNumber', 'Customer', 'Phone', 'Governorate', 'City', 'Status', 'Payment', 'Total(EGP)', 'Date'];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${o.customerName}"`,
      o.customerPhone,
      o.governorate,
      o.city,
      o.status,
      o.paymentMethod,
      o.total,
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `home-station-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.orders}</h1>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338]"
        >
          <Download className="w-4 h-4 text-[#D99B26]" />
          <span>{locale === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={locale === 'ar' ? 'بحث برقم الطلب أو العميل أو الهاتف...' : 'Search order #, customer, phone...'}
          className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm font-semibold"
        >
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">#</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'العميل' : 'Customer'}</th>
              <th className="py-3.5 px-4 text-start">{t.checkout.governorate}</th>
              <th className="py-3.5 px-4 text-start">{t.orderConfirmation.status}</th>
              <th className="py-3.5 px-4 text-start">{t.cart.total}</th>
              <th className="py-3.5 px-4 text-end">{locale === 'ar' ? 'إدارة' : 'Manage'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {isLoading ? (
              <tr><td colSpan={6} className="p-8 text-center text-neutral-400">Loading...</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#F8F5EF]/60">
                  <td className="py-3 px-4 font-bold text-[#0D1B4C]">{o.orderNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold">{o.customerName}</p>
                    <p className="text-xs text-neutral-500">{o.customerPhone}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">{o.governorate} — {o.city}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEE6D9] text-[#0D1B4C] text-xs font-bold">
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold">{Number(o.total).toLocaleString()} {t.currency}</td>
                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(o);
                        setNextStatus(o.status);
                        setInternalNotes(o.internalNotes || '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#D99B26]" />
                      <span>{locale === 'ar' ? 'عرض' : 'View'}</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEE6D9] pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#0D1B4C]">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-neutral-500">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 rounded-lg hover:bg-[#EEE6D9]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F8F5EF] p-4 rounded-2xl">
              <div>
                <p className="text-xs text-neutral-500 font-bold uppercase">Customer</p>
                <p className="font-bold text-[#0D1B4C]">{selectedOrder.customerName}</p>
                <p>{selectedOrder.customerPhone}</p>
                {selectedOrder.customerEmail && <p className="text-xs">{selectedOrder.customerEmail}</p>}
              </div>
              <div>
                <p className="text-xs text-neutral-500 font-bold uppercase">Delivery</p>
                <p>{selectedOrder.detailedAddress}</p>
                <p className="font-semibold">{selectedOrder.city}, {selectedOrder.governorate}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-neutral-500">Order Items</p>
              {selectedOrder.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-sm border-b border-[#EEE6D9] pb-2">
                  <span>{item.quantity} × {item.productName} ({item.sku})</span>
                  <span className="font-bold">{Number(item.lineTotal).toLocaleString()} {t.currency}</span>
                </div>
              ))}
              <div className="flex justify-between text-base font-extrabold text-[#0D1B4C] pt-1">
                <span>{t.cart.total}</span>
                <span>{Number(selectedOrder.total).toLocaleString()} {t.currency}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Update Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm font-semibold"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-500 mb-1">Internal Notes</label>
                <input
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Staff notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C8B79E] text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-3 border-t border-[#EEE6D9]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C8B79E] text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Invoice</span>
                </button>
                <a
                  href={`https://wa.me/2${selectedOrder.customerPhone.replace(/^0/, '')}?text=${encodeURIComponent(
                    `Hello ${selectedOrder.customerName}, regarding your Home Station order ${selectedOrder.orderNumber}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleStatusSave}
                className="px-6 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-sm font-bold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
