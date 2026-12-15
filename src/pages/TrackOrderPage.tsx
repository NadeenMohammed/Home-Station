import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  PackageSearch,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import type { Order } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

const ORDER_STEPS = [
  { key: 'PENDING', labelEn: 'Order Placed', labelAr: 'تم الطلب', icon: ShoppingBag },
  { key: 'CONFIRMED', labelEn: 'Confirmed', labelAr: 'تم التأكيد', icon: CheckCircle2 },
  { key: 'PROCESSING', labelEn: 'Preparing', labelAr: 'قيد التجهيز', icon: Package },
  { key: 'SHIPPED', labelEn: 'Shipped', labelAr: 'تم الشحن', icon: Truck },
  { key: 'DELIVERED', labelEn: 'Delivered', labelAr: 'تم التوصيل', icon: PackageCheck },
] as const;

export function TrackOrderPage() {
  const { locale, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialOrder = searchParams.get('order') || '';
  const [orderNum, setOrderNum] = useState(initialOrder);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title =
      locale === 'ar' ? 'تتبع الطلب | هوم ستيشن' : 'Track Your Order | Home Station';
  }, [locale]);

  const fetchOrder = useCallback(async (num: string) => {
    const clean = num.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(clean)}`);
      setOrder(res.order);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === 'ar'
            ? 'لم يتم العثور على الطلب. يرجى التأكد من رقم الطلب.'
            : 'Order not found. Please verify your order number.'
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    if (initialOrder) {
      fetchOrder(initialOrder);
    }
  }, [initialOrder, fetchOrder]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNum.trim()) return;
    setSearchParams({ order: orderNum.trim() });
    await fetchOrder(orderNum);
  };

  const currentStepIdx = order
    ? ORDER_STEPS.findIndex((s) => s.key === order.status)
    : -1;
  const isCancelledOrRefunded =
    order?.status === 'CANCELLED' || order?.status === 'REFUNDED';

  return (
    <div className="bg-[#F8F5EF] min-h-[75vh]">
      {/* Hero Banner */}
      <section className="bg-[#0D1B4C] text-white border-b-4 border-[#D99B26]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 text-center space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26] flex items-center justify-center gap-2"
          >
            <Link to="/" className="hover:text-white transition-colors">
              {t.nav.home}
            </Link>
            <span>/</span>
            <span className="text-white/85">{t.nav.trackOrder}</span>
          </nav>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            {t.nav.trackOrder}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto">
            {locale === 'ar'
              ? 'أدخل رقم طلبك (مثال: HS-2026-1001) لمتابعة حالة التجهيز والشحن لحظة بلحظة.'
              : 'Enter your Home Station order number (e.g. HS-2026-1001) to view live progress and delivery details.'}
          </p>

          {/* Search Form */}
          <form
            onSubmit={handleTrack}
            className="max-w-xl mx-auto flex flex-col sm:flex-row gap-3 pt-3"
          >
            <div className="relative flex-1">
              <PackageSearch className="w-5 h-5 text-[#0D1B4C]/60 absolute start-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={orderNum}
                onChange={(e) => setOrderNum(e.target.value)}
                placeholder="HS-2026-..."
                className="w-full ps-12 pe-4 py-3.5 rounded-2xl bg-white text-[#282522] text-sm font-bold shadow-lg focus:outline-none focus:ring-2 focus:ring-[#D99B26]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-7 py-3.5 rounded-2xl bg-[#D99B26] hover:bg-[#E8B857] text-[#0D1B4C] font-extrabold text-sm shadow-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#0D1B4C] border-t-transparent animate-spin" />
              ) : (
                <span>{locale === 'ar' ? 'تتبع الطلب' : 'Track Order'}</span>
              )}
            </button>
          </form>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl bg-rose-50 text-rose-800 text-sm font-medium border border-rose-200 flex items-center gap-3 max-w-2xl mx-auto"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        {order && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Order Header + Progress Stepper */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/40 shadow-sm space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEE6D9] pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                    {t.orderConfirmation.orderNumber}
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#0D1B4C] mt-0.5">
                    {order.orderNumber}
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    {locale === 'ar' ? 'تاريخ الطلب: ' : 'Placed on: '}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                      isCancelledOrRefunded
                        ? 'bg-rose-100 text-rose-700'
                        : order.status === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#0D1B4C] text-[#D99B26]'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              </div>

              {/* Visual Stepper */}
              {isCancelledOrRefunded ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm text-rose-800">
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>
                    {locale === 'ar'
                      ? `تم تحديث حالة هذا الطلب إلى ${order.status}. للمزيد من التفاصيل تواصل معنا.`
                      : `This order is currently marked as ${order.status}. Contact our support team if you need assistance.`}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {ORDER_STEPS.map((step, idx) => {
                    const completed = currentStepIdx >= idx;
                    const isCurrent = currentStepIdx === idx;
                    const StepIcon = step.icon;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-2xl p-3.5 border text-center space-y-2 transition-all ${
                          isCurrent
                            ? 'bg-[#0D1B4C] text-white border-[#D99B26] shadow-md'
                            : completed
                              ? 'bg-[#F8F5EF] text-[#0D1B4C] border-[#D99B26]/60'
                              : 'bg-neutral-50 text-neutral-400 border-neutral-200'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-full mx-auto flex items-center justify-center ${
                            isCurrent
                              ? 'bg-[#D99B26] text-[#0D1B4C]'
                              : completed
                                ? 'bg-[#0D1B4C] text-[#D99B26]'
                                : 'bg-neutral-200 text-neutral-400'
                          }`}
                        >
                          <StepIcon className="w-4 h-4" />
                        </div>
                        <p className="text-xs font-bold">
                          {locale === 'ar' ? step.labelAr : step.labelEn}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Details + Timeline Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Items & Totals */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/40 shadow-sm space-y-5">
                <h3 className="font-extrabold text-lg text-[#0D1B4C]">
                  {locale === 'ar' ? 'ملخص المنتجات' : 'Order Items'}
                </h3>

                <div className="divide-y divide-[#EEE6D9]">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0D1B4C] truncate">{item.productName}</p>
                        <p className="text-xs text-neutral-500">
                          {item.variantLabel ? `${item.variantLabel} • ` : ''}
                          {locale === 'ar' ? 'الكمية:' : 'Qty:'} {item.quantity}
                        </p>
                      </div>
                      <span className="font-extrabold text-[#0D1B4C] shrink-0">
                        {Number(item.lineTotal).toLocaleString()} {t.currency}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#EEE6D9] pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>{t.cart.subtotal}</span>
                    <span>{Number(order.subtotal).toLocaleString()} {t.currency}</span>
                  </div>
                  {Number(order.discountAmount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>{t.cart.discount}</span>
                      <span>-{Number(order.discountAmount).toLocaleString()} {t.currency}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>{t.cart.shipping}</span>
                    <span>
                      {Number(order.shippingFee) === 0
                        ? t.cart.freeShipping
                        : `${Number(order.shippingFee).toLocaleString()} ${t.currency}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-3">
                    <span>{t.cart.total}</span>
                    <span>{Number(order.total).toLocaleString()} {t.currency}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Info + Timeline */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-[#C8B79E]/40 shadow-sm space-y-3 text-sm">
                  <h3 className="font-extrabold text-base text-[#0D1B4C] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#D99B26]" />
                    <span>{locale === 'ar' ? 'بيانات التوصيل والدفع' : 'Delivery & Payment'}</span>
                  </h3>
                  <p className="font-bold text-[#0D1B4C]">{order.customerName}</p>
                  <p className="text-neutral-600" dir="ltr">{order.customerPhone}</p>
                  <p className="text-neutral-600">
                    {order.detailedAddress}, {order.city}, {order.governorate}
                  </p>
                  <div className="pt-2 border-t border-[#EEE6D9] flex items-center gap-2 text-xs font-semibold text-[#0D1B4C]">
                    <CreditCard className="w-4 h-4 text-[#D99B26]" />
                    <span>
                      {order.paymentMethod} ({order.paymentStatus})
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-[#C8B79E]/40 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-base text-[#0D1B4C] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#D99B26]" />
                    <span>{locale === 'ar' ? 'سجل حالة الطلب' : 'Status Timeline'}</span>
                  </h3>
                  <div className="space-y-3.5">
                    {(order.statusHistory || []).map((h) => (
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
              </div>
            </div>

            {/* Support Bar */}
            <div className="rounded-3xl bg-[#0D1B4C] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-white/85">
                {locale === 'ar'
                  ? 'هل لديك استفسار بخصوص هذا الطلب؟ تواصل معنا مباشرة.'
                  : 'Need help with this order? Message our team directly with your order number.'}
              </p>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href={`https://wa.me/201098336319?text=${encodeURIComponent(
                    `Hello Home Station, I would like to check on order ${order.orderNumber}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D99B26] text-[#0D1B4C] font-bold text-xs"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
                <Link
                  to="/contact"
                  className="px-5 py-2.5 rounded-full border border-white/30 text-white font-semibold text-xs hover:bg-white/10"
                >
                  {t.nav.contact}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
