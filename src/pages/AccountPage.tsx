import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch } from '../services/api';
import type { Order } from '../types';

interface AccountPageProps {
  defaultMode?: 'login' | 'register';
}

export function AccountPage({ defaultMode = 'login' }: AccountPageProps) {
  const { user, isAdmin, login, register, logout } = useAuth();
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('hs_remember_email') || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('hs_remember_email')));
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(defaultMode);
    setFormError(null);
  }, [defaultMode]);

  useEffect(() => {
    if (!user) {
      document.title =
        mode === 'login'
          ? locale === 'ar'
            ? 'تسجيل الدخول | هوم ستيشن'
            : 'Sign In | Home Station'
          : locale === 'ar'
            ? 'إنشاء حساب | هوم ستيشن'
            : 'Create Account | Home Station';
    } else if (user.name) {
      document.title =
        locale === 'ar'
          ? `${user.name} | حسابي - هوم ستيشن`
          : `${user.name} | My Account - Home Station`;
    }
  }, [mode, locale, user]);

  const { data: ordersData } = useQuery({
    queryKey: ['my-orders', user?.id],
    queryFn: () => apiFetch<{ orders: Order[] }>('/api/orders'),
    enabled: Boolean(user),
  });

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, labelEn: '', labelAr: '', color: 'bg-neutral-200', width: '0%' };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) || /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;

    if (score <= 1) return { score, labelEn: 'Weak', labelAr: 'ضعيفة', color: 'bg-rose-500', width: '25%' };
    if (score === 2) return { score, labelEn: 'Fair', labelAr: 'متوسطة', color: 'bg-amber-500', width: '50%' };
    if (score === 3) return { score, labelEn: 'Good', labelAr: 'جيدة', color: 'bg-sky-500', width: '75%' };
    return { score, labelEn: 'Strong', labelAr: 'قوية', color: 'bg-emerald-600', width: '100%' };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError(locale === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setFormError(locale === 'ar' ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setFormError(
          locale === 'ar'
            ? 'يجب أن تكون كلمة المرور 8 أحرف على الأقل.'
            : 'Password must be at least 8 characters long.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setFormError(
          locale === 'ar'
            ? 'كلمة المرور وتأكيد كلمة المرور غير متطابقتين.'
            : 'Passwords do not match.'
        );
        return;
      }
      if (!acceptedTerms) {
        setFormError(
          locale === 'ar'
            ? 'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية.'
            : 'Please accept the Terms & Conditions and Privacy Policy.'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const loggedIn =
        mode === 'login'
          ? await login(trimmedEmail, password)
          : await register({ name: name.trim(), email: trimmedEmail, phone: phone.trim(), password });

      if (mode === 'login') {
        if (rememberMe) localStorage.setItem('hs_remember_email', trimmedEmail);
        else localStorage.removeItem('hs_remember_email');
      }

      showToast(
        mode === 'login'
          ? locale === 'ar'
            ? 'تم تسجيل الدخول بنجاح'
            : 'Welcome back to Home Station!'
          : locale === 'ar'
            ? 'تم إنشاء حسابك بنجاح'
            : 'Account created successfully!',
        'success'
      );

      if (['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER', 'ORDER_MANAGER'].includes(loggedIn.role)) {
        navigate('/admin');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[82vh] bg-[#F8F5EF] py-10 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="max-w-5xl w-full mx-auto bg-white rounded-[2rem] overflow-hidden shadow-2xl border border-[#C8B79E]/40 grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left Brand Panel */}
          <div className="lg:col-span-5 relative bg-[#0D1B4C] text-white p-8 sm:p-10 flex flex-col justify-between min-h-[240px] lg:min-h-[560px]">
            <img
              src="/uploads/banners/hero-slide-1.jpg"
              alt="Home Station Luxury Bedding"
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B4C] via-[#0D1B4C]/80 to-[#0D1B4C]/65" />

            <div className="relative z-10 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#D99B26]/50 text-[#E8B857] text-[11px] font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                Home Station
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {locale === 'ar'
                  ? 'مرحباً بك في بيت الراحة والأناقة'
                  : 'Welcome to Calm Nights & Timeless Comfort'}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                {locale === 'ar'
                  ? 'سجل الدخول لمتابعة طلباتك، حفظ اختياراتك المفضلة، وإتمام الشراء بسهولة.'
                  : 'Sign in or create an account to track your orders, manage saved favorites, and enjoy faster checkout.'}
              </p>
            </div>

            <div className="relative z-10 space-y-3 pt-8 text-xs text-white/85 hidden sm:block">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D99B26] shrink-0" />
                <span>
                  {locale === 'ar'
                    ? 'دفع آمن عند الاستلام أو بالتحويل البنكي'
                    : 'Cash on Delivery & Bank Transfer available'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#D99B26] shrink-0" />
                <span>
                  {locale === 'ar'
                    ? 'توصيل لجميع محافظات مصر مع تتبع الطلب'
                    : 'Nationwide delivery across Egypt with live tracking'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            {/* Mode Switcher */}
            <div className="flex rounded-2xl bg-[#F8F5EF] p-1 border border-[#C8B79E]/40 mb-7">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setFormError(null);
                }}
                className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#0D1B4C] text-white shadow-sm'
                    : 'text-[#0D1B4C]/70 hover:text-[#0D1B4C]'
                }`}
              >
                {locale === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setFormError(null);
                }}
                className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#0D1B4C] text-white shadow-sm'
                    : 'text-[#0D1B4C]/70 hover:text-[#0D1B4C]'
                }`}
              >
                {locale === 'ar' ? 'إنشاء حساب' : 'Create Account'}
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C]">
                    {mode === 'login'
                      ? locale === 'ar'
                        ? 'تسجيل الدخول إلى حسابك'
                        : 'Sign In to Your Account'
                      : locale === 'ar'
                        ? 'إنشاء حساب جديد'
                        : 'Create Your Account'}
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                    {mode === 'login'
                      ? locale === 'ar'
                        ? 'أدخل بريدك الإلكتروني وكلمة المرور للمتابعة.'
                        : 'Enter your email and password to continue.'
                      : locale === 'ar'
                        ? 'أكمل البيانات التالية لإنشاء حسابك في هوم ستيشن.'
                        : 'Fill in your details below to join Home Station.'}
                  </p>
                </div>

                {formError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                          {t.checkout.fullName} *
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Full name'}
                            className="w-full ps-10 pe-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C] focus:ring-2 focus:ring-[#0D1B4C]/10 transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                          {t.checkout.phone}
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="010xxxxxxxx"
                            className="w-full ps-10 pe-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C] focus:ring-2 focus:ring-[#0D1B4C]/10 transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                      {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'} *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full ps-10 pe-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C] focus:ring-2 focus:ring-[#0D1B4C]/10 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-neutral-600">
                        {locale === 'ar' ? 'كلمة المرور' : 'Password'} *
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setForgotOpen((f) => !f)}
                          className="text-xs font-semibold text-[#0D1B4C] hover:text-[#D99B26] cursor-pointer"
                        >
                          {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full ps-10 pe-11 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C] focus:ring-2 focus:ring-[#0D1B4C]/10 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-[#0D1B4C] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Password Strength Indicator on Register */}
                    {mode === 'register' && password.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                            style={{ width: passwordStrength.width }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-neutral-500">
                          <span>
                            {locale === 'ar' ? '8 أحرف على الأقل' : 'At least 8 characters'}
                          </span>
                          <span className="font-bold text-[#0D1B4C]">
                            {locale === 'ar' ? passwordStrength.labelAr : passwordStrength.labelEn}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                        {locale === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'} *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full ps-10 pe-11 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm focus:outline-none focus:border-[#0D1B4C] focus:ring-2 focus:ring-[#0D1B4C]/10 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((s) => !s)}
                          className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-[#0D1B4C] cursor-pointer"
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'login' ? (
                    <label className="flex items-center gap-2 text-xs font-medium text-neutral-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded accent-[#0D1B4C] w-4 h-4"
                      />
                      <span>{locale === 'ar' ? 'تذكر بريدي الإلكتروني' : 'Remember my email'}</span>
                    </label>
                  ) : (
                    <label className="flex items-start gap-2.5 text-xs font-medium text-neutral-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="rounded accent-[#0D1B4C] w-4 h-4 mt-0.5"
                      />
                      <span>
                        {locale === 'ar' ? 'أوافق على ' : 'I agree to the '}
                        <Link to="/terms" className="text-[#0D1B4C] font-bold underline">
                          {t.footer.terms}
                        </Link>
                        {locale === 'ar' ? ' و' : ' & '}
                        <Link to="/privacy-policy" className="text-[#0D1B4C] font-bold underline">
                          {t.footer.privacyPolicy}
                        </Link>
                      </span>
                    </label>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    ) : (
                      <>
                        <span>
                          {mode === 'login'
                            ? locale === 'ar'
                              ? 'تسجيل الدخول'
                              : 'Sign In'
                            : locale === 'ar'
                              ? 'إنشاء الحساب'
                              : 'Create Account'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#D99B26] rtl:rotate-180" />
                      </>
                    )}
                  </motion.button>
                </form>

                {/* Forgot Password Support Notice */}
                {forgotOpen && mode === 'login' && (
                  <div className="p-4 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/60 text-xs text-neutral-700 space-y-2">
                    <p className="font-bold text-[#0D1B4C] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#D99B26]" />
                      {locale === 'ar' ? 'استعادة كلمة المرور' : 'Need Help Accessing Your Account?'}
                    </p>
                    <p>
                      {locale === 'ar'
                        ? 'تواصل مع فريق الدعم عبر البريد أو واتساب وسنساعدك في إعادة تعيين كلمة المرور بأمان.'
                        : 'Contact our support team via email or WhatsApp with your registered email address to verify and reset your password.'}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        to="/contact"
                        className="px-3 py-1.5 rounded-lg bg-[#0D1B4C] text-white font-bold"
                      >
                        {t.nav.contact}
                      </Link>
                      <a
                        href="https://wa.me/201098336319"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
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
            <p className="text-sm text-neutral-500">
              {user.email} • {user.role}
            </p>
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-[#0D1B4C]">
          {locale === 'ar' ? 'طلباتي السابقة' : 'My Order History'}
        </h2>
        {!ordersData?.orders?.length ? (
          <p className="text-sm text-neutral-500">
            {locale === 'ar' ? 'لا توجد طلبات مسجلة بعد.' : 'No orders placed yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {ordersData.orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/40"
              >
                <div>
                  <p className="font-bold text-sm text-[#0D1B4C]">{o.orderNumber}</p>
                  <p className="text-xs text-neutral-500">
                    {new Date(o.createdAt).toLocaleDateString()} • {o.status}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-extrabold text-sm text-[#0D1B4C]">
                    {Number(o.total).toLocaleString()} {t.currency}
                  </span>
                  <Link
                    to={`/track-order?order=${encodeURIComponent(o.orderNumber)}`}
                    className="text-xs font-bold text-[#D99B26] hover:underline"
                  >
                    {t.nav.trackOrder}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
