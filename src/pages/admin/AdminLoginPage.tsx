import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { BrandLogo } from '../../components/common/BrandLogo';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER', 'ORDER_MANAGER'];

export function AdminLoginPage() {
  const { user, loading, isAdmin, login, logout } = useAuth();
  const { locale, toggleLocale } = useLanguage();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D1B4C] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-white/30 border-t-[#D99B26] animate-spin" />
      </div>
    );
  }

  if (user && isAdmin) {
    const target = (location.state as { from?: string } | null)?.from || '/admin';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedUser = await login(email.trim(), password);
      if (!ADMIN_ROLES.includes(signedUser.role)) {
        await logout();
        setError(
          isAr
            ? 'هذا الحساب لا يملك صلاحيات الدخول إلى لوحة الإدارة.'
            : 'Administrator privileges are required to access the Admin Dashboard.'
        );
        return;
      }
      const target = (location.state as { from?: string } | null)?.from || '/admin';
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'بيانات الدخول غير صحيحة'
            : 'Invalid email or password'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1B4C] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="text-xs font-semibold text-white/75 hover:text-[#D99B26] transition-colors"
        >
          {isAr ? '← العودة للمتجر' : '← Back to Storefront'}
        </Link>
        <button
          type="button"
          onClick={toggleLocale}
          className="px-3 py-1.5 rounded-lg border border-white/20 text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          {locale === 'en' ? 'العربية' : 'EN'}
        </button>
      </div>

      <div className="w-full max-w-md mx-auto my-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-[#C8B79E]/30 space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex bg-[#F8F5EF] rounded-2xl px-5 py-3 border border-[#C8B79E]/30">
              <BrandLogo variant="light" size="sm" />
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D99B26]">
              <ShieldCheck className="w-4 h-4" />
              <span>{isAr ? 'بوابة الإدارة' : 'Admin Portal'}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#0D1B4C]">
              {isAr ? 'تسجيل دخول الإدارة' : 'Administrator Sign In'}
            </h1>
            <p className="text-xs text-neutral-500">
              {isAr
                ? 'مخصص للمشرفين ومديري المتجر فقط.'
                : 'Restricted to authorized Home Station administrators.'}
            </p>
          </div>

          {user && !isAdmin && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {isAr
                ? 'أنت مسجل حالياً بحساب عميل. سجل الدخول بحساب إداري للمتابعة.'
                : 'You are currently signed in with a customer account. Please sign in with an administrator account.'}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                {isAr ? 'البريد الإلكتروني الإداري' : 'Admin Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@homestation-eg.com"
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pe-11 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute inset-y-0 end-3 flex items-center text-neutral-500 hover:text-[#0D1B4C]"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#D99B26]" />
              <span>
                {submitting
                  ? isAr
                    ? 'جاري التحقق...'
                    : 'Signing In...'
                  : isAr
                    ? 'دخول لوحة التحكم'
                    : 'Sign In to Dashboard'}
              </span>
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-[11px] text-white/50">
        Home Station Admin Portal — Secure Role-Based Access
      </p>
    </div>
  );
}
