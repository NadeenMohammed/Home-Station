import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  totalOrders: number;
  totalSpending: number;
}

export function AdminCustomersPage() {
  const { locale, t } = useLanguage();
  const [search, setSearch] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-customers', search],
    queryFn: () =>
      apiFetch<{ customers: CustomerRow[] }>(`/api/customers?search=${encodeURIComponent(search)}`),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.admin.customers}</h1>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={locale === 'ar' ? 'بحث بالاسم أو البريد أو الهاتف...' : 'Search customers...'}
        className="w-full max-w-md px-4 py-2.5 rounded-xl bg-white border border-[#C8B79E] text-sm"
      />

      <div className="bg-white rounded-2xl border border-[#C8B79E]/35 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#0D1B4C] text-white text-xs uppercase">
            <tr>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'الاسم' : 'Name'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'البريد' : 'Email'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'الهاتف' : 'Phone'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'الطلبات' : 'Orders'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'إجمالي الإنفاق' : 'Total Spending'}</th>
              <th className="py-3.5 px-4 text-start">{locale === 'ar' ? 'تاريخ التسجيل' : 'Joined'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEE6D9]">
            {(data?.customers || []).map((c) => (
              <tr key={c.id} className="hover:bg-[#F8F5EF]/60">
                <td className="py-3 px-4 font-bold text-[#0D1B4C]">{c.name}</td>
                <td className="py-3 px-4">{c.email}</td>
                <td className="py-3 px-4">{c.phone || '—'}</td>
                <td className="py-3 px-4 font-bold">{c.totalOrders}</td>
                <td className="py-3 px-4 font-bold text-emerald-700">
                  {c.totalSpending.toLocaleString()} {t.currency}
                </td>
                <td className="py-3 px-4 text-xs text-neutral-500">
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
