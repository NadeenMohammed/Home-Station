import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Order } from '../../types';

interface StatsResponse {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalRevenue: number;
    totalProducts: number;
    activeProducts: number;
    registeredCustomers: number;
    lowStockProducts: number;
  };
  latestCustomers: Array<{ id: number; name: string; email: string; createdAt: string }>;
  recentActivities: Array<{ id: number; action: string; entityType: string; createdAt: string; user?: { name: string } }>;
}

interface SalesResponse {
  monthlySales: Array<{ month: string; revenue: number; orders: number }>;
  revenueByCategory: Array<{ nameEn: string; nameAr: string; revenue: number }>;
  bestSellingProducts: Array<{ id: number; name: string; sku: string; units: number; revenue: number }>;
  orderStatusBreakdown: Array<{ status: string; count: number }>;
}

export function AdminOverviewPage() {
  const { locale, t } = useLanguage();

  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => apiFetch<StatsResponse>('/api/dashboard/stats'),
  });

  const { data: salesData } = useQuery({
    queryKey: ['admin-sales'],
    queryFn: () => apiFetch<SalesResponse>('/api/dashboard/sales'),
  });

  const { data: recentData } = useQuery({
    queryKey: ['admin-recent-orders'],
    queryFn: () => apiFetch<{ orders: Order[] }>('/api/dashboard/recent-orders'),
  });

  const { data: lowStockData } = useQuery({
    queryKey: ['admin-low-stock'],
    queryFn: () =>
      apiFetch<{
        items: Array<{
          id: number;
          sku: string;
          size: string | null;
          stockQuantity: number;
          product: { translations: Array<{ locale: string; name: string }> };
        }>;
      }>('/api/dashboard/low-stock'),
  });

  const s = statsData?.stats;
  const cards = [
    { label: t.admin.totalRevenue, value: `${(s?.totalRevenue ?? 0).toLocaleString()} ${t.currency}`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
    { label: t.admin.totalOrders, value: s?.totalOrders ?? 0, icon: ShoppingCart, color: 'text-[#0D1B4C] bg-[#EEE6D9]' },
    { label: t.admin.pendingOrders, value: s?.pendingOrders ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: t.admin.completedOrders, value: s?.completedOrders ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: t.admin.totalProducts, value: `${s?.activeProducts ?? 0} / ${s?.totalProducts ?? 0}`, icon: Package, color: 'text-[#0D1B4C] bg-[#EEE6D9]' },
    { label: t.admin.customersCount, value: s?.registeredCustomers ?? 0, icon: Users, color: 'text-indigo-700 bg-indigo-50' },
    { label: t.admin.lowStock, value: s?.lowStockProducts ?? 0, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50' },
  ];

  const monthly = salesData?.monthlySales || [];
  const maxRevenue = Math.max(1, ...monthly.map((m) => m.revenue));

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.overview}</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-5 border border-[#C8B79E]/35 shadow-sm flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold text-neutral-500">{c.label}</p>
              <p className="text-2xl font-extrabold text-[#0D1B4C] mt-1">{c.value}</p>
            </div>
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.color}`}>
              <c.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#0D1B4C] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#D99B26]" />
              <span>{t.admin.salesOverview}</span>
            </h2>
          </div>

          {monthly.length === 0 ? (
            <p className="text-sm text-neutral-500 py-8 text-center">No sales data yet.</p>
          ) : (
            <div className="flex items-end gap-4 h-52 pt-4">
              {monthly.map((m) => (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-[#0D1B4C]">
                    {m.revenue.toLocaleString()}
                  </span>
                  <div
                    className="w-full max-w-[52px] rounded-t-xl bg-gradient-to-t from-[#0D1B4C] to-[#D99B26] transition-all"
                    style={{ height: `${Math.max(12, (m.revenue / maxRevenue) * 100)}%` }}
                  />
                  <span className="text-xs font-medium text-neutral-500">{m.month}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
          <h2 className="font-bold text-base text-[#0D1B4C]">{t.admin.revenueByCategory}</h2>
          <div className="space-y-3">
            {(salesData?.revenueByCategory || []).map((cat, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{locale === 'ar' ? cat.nameAr : cat.nameEn}</span>
                  <span className="text-[#0D1B4C]">{cat.revenue.toLocaleString()} {t.currency}</span>
                </div>
                <div className="h-2 rounded-full bg-[#EEE6D9] overflow-hidden">
                  <div className="h-full bg-[#0D1B4C] rounded-full" style={{ width: '75%' }} />
                </div>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-sm text-[#0D1B4C] pt-4 border-t border-[#EEE6D9]">
            {t.admin.bestSellers}
          </h3>
          <div className="space-y-2">
            {(salesData?.bestSellingProducts || []).map((p) => (
              <div key={p.id} className="flex justify-between text-xs">
                <span className="truncate font-medium">{p.name}</span>
                <span className="font-bold text-[#D99B26] shrink-0">{p.units} sold</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#0D1B4C]">{t.admin.recentOrders}</h2>
            <Link to="/admin/orders" className="text-xs font-bold text-[#D99B26] hover:underline">
              {t.home.viewAll}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EEE6D9] text-neutral-500">
                  <th className="py-2 text-start">#</th>
                  <th className="py-2 text-start">{locale === 'ar' ? 'العميل' : 'Customer'}</th>
                  <th className="py-2 text-start">{t.orderConfirmation.status}</th>
                  <th className="py-2 text-end">{t.cart.total}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE6D9]">
                {(recentData?.orders || []).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-bold text-[#0D1B4C]">{o.orderNumber}</td>
                    <td className="py-2.5">{o.customerName}</td>
                    <td className="py-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#EEE6D9] text-[#0D1B4C] font-bold">
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-end font-bold">
                      {Number(o.total).toLocaleString()} {t.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#C8B79E]/35 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[#0D1B4C] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>{t.admin.lowStock}</span>
            </h2>
            <Link to="/admin/inventory" className="text-xs font-bold text-[#D99B26] hover:underline">
              {t.admin.inventory}
            </Link>
          </div>

          <div className="space-y-2.5">
            {(lowStockData?.items || []).map((v) => {
              const prodName =
                v.product.translations.find((tr) => tr.locale === locale)?.name || v.sku;
              return (
                <div
                  key={v.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-rose-50/60 border border-rose-200/70 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0D1B4C]">{prodName}</p>
                    <p className="text-neutral-500">SKU: {v.sku} {v.size ? `• ${v.size}` : ''}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-bold">
                    {v.stockQuantity} left
                  </span>
                </div>
              );
            })}
            {(lowStockData?.items || []).length === 0 && (
              <p className="text-xs text-neutral-500 py-4 text-center">All stock levels look healthy!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
