import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, LogOut, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch } from '../services/api';
import type { Order } from '../types';

export function AccountPage() {
  const { user, isAdmin, login, register, logout } = useAuth();
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: ordersData } = useQuery({
    queryKey: ['my-orders', user?.id],
    queryFn: () => apiFetch<{ orders: Order[] }>('/api/orders'),
    enabled: Boolean(user),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const loggedIn =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, phone, password });
      showToast(locale === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Welcome back!', 'success');
      if (['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER', 'ORDER_MANAGER'].includes(loggedIn.role)) {
        navigate('/admin');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl p-8 border border-[#C8B79E]/40 shadow-xl space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
              {mode === 'login'
                ? locale === 'ar'
                  ? 'تسجيل الدخول'
                  : 'Sign In'
                : locale === 'ar'
                  ? 'إنشاء حساب جديد'
                  : 'Create Account'}
            </h1>
            <p className="text-xs text-neutral-500">Home Station — For Bedding and Linens</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.checkout.fullName}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.checkout.phone}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
              </>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
              className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={locale === 'ar' ? 'كلمة المرور' : 'Password'}
              className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {submitting
                ? '...'
                : mode === 'login'
                  ? locale === 'ar'
                    ? 'دخول'
                    : 'Sign In'
                  : locale === 'ar'
                    ? 'تسجيل'
                    : 'Register'}
            </button>
          </form>

          <div className="text-center text-xs">
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}
              className="text-[#0D1B4C] font-bold hover:text-[#D99B26] underline"
            >
              {mode === 'login'
                ? locale === 'ar'
                  ? 'ليس لديك حساب؟ أنشئ حساباً'
                  : "Don't have an account? Register"
                : locale === 'ar'
                  ? 'لديك حساب بالفعل؟ سجل دخول'
                  : 'Already have an account? Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0D1B4C] text-[#D99B26] flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0D1B4C]">{user.name}</h1>
            <p className="text-sm text-neutral-500">{user.email} • {user.role}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold"
            >
              <LayoutDashboard className="w-4 h-4 text-[#D99B26]" />
              <span>{t.nav.admin}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C8B79E] text-xs font-bold text-[#282522] hover:bg-[#EEE6D9]"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-[#0D1B4C]">
          {locale === 'ar' ? 'سجل طلباتي' : 'My Order History'}
        </h2>
        {ordersData?.orders?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EEE6D9] text-neutral-500 text-xs uppercase">
                  <th className="py-3 text-start">{t.orderConfirmation.orderNumber}</th>
                  <th className="py-3 text-start">{t.orderConfirmation.status}</th>
                  <th className="py-3 text-start">{t.cart.total}</th>
                  <th className="py-3 text-start">{locale === 'ar' ? 'التاريخ' : 'Date'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE6D9]">
                {ordersData.orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-bold text-[#0D1B4C]">
                      <Link to={`/track-order?order=${o.orderNumber}`} className="hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3">
                      <span className="px-2.5 py-1 rounded-full bg-[#EEE6D9] text-[#0D1B4C] text-xs font-bold">
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3 font-bold">{Number(o.total).toLocaleString()} {t.currency}</td>
                    <td className="py-3 text-neutral-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            {locale === 'ar' ? 'لا توجد طلبات سابقة.' : 'No orders yet.'}
          </p>
        )}
      </div>
    </div>
  );
}
