import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Banknote, Building2, ShieldCheck } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch } from '../services/api';
import { getLocalizedText } from '../i18n/translations';
import type { Order } from '../types';

const GOVERNORATES = [
  'Cairo',
  'Giza',
  'Alexandria',
  'Dakahlia',
  'Sharqia',
  'Gharbia',
  'Monufia',
  'Qalyubia',
  'Beheira',
  'Port Said',
  'Suez',
  'Ismailia',
  'Red Sea',
  'Luxor',
  'Aswan',
];

export function CheckoutPage() {
  const { locale, t } = useLanguage();
  const { user } = useAuth();
  const { items, subtotal, couponCode, discountAmount, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [governorate, setGovernorate] = useState('Cairo');
  const [city, setCity] = useState('');
  const [detailedAddress, setDetailedAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER'>('COD');
  const [submitting, setSubmitting] = useState(false);

  const { data: cmsData } = useQuery({
    queryKey: ['cms-checkout'],
    queryFn: () =>
      apiFetch<{
        settings?: Record<string, string>;
        shippingZones?: Array<{
          id: number;
          governorate: string;
          baseFee: number | string;
          freeAbove: number | string | null;
          estimatedDays: string | null;
          isActive: boolean;
        }>;
      }>('/api/cms'),
  });

  const activeZones = (cmsData?.shippingZones || []).filter((z) => z.isActive);
  const governorateOptions =
    activeZones.length > 0 ? activeZones.map((z) => z.governorate) : GOVERNORATES;

  useEffect(() => {
    if (activeZones.length > 0 && !activeZones.some((z) => z.governorate === governorate)) {
      setGovernorate(activeZones[0].governorate);
    }
  }, [activeZones, governorate]);

  const matchedZone = activeZones.find(
    (z) => z.governorate.toLowerCase() === governorate.toLowerCase()
  );
  const defaultFee = Number(cmsData?.settings?.default_shipping_fee || 65);
  const defaultFreeThreshold = Number(cmsData?.settings?.free_shipping_threshold || 3000);
  const baseFee = matchedZone ? Number(matchedZone.baseFee) : defaultFee;
  const freeThreshold = matchedZone?.freeAbove ? Number(matchedZone.freeAbove) : defaultFreeThreshold;

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = discountedSubtotal >= freeThreshold ? 0 : baseFee;
  const total = discountedSubtotal + shippingFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !city.trim() || !detailedAddress.trim()) {
      showToast(t.checkout.validationError, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          governorate,
          city,
          detailedAddress,
          orderNotes,
          paymentMethod,
          couponCode: couponCode || undefined,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      clearCart();
      navigate(`/order-confirmation/${res.order.orderNumber}`, { state: { order: res.order } });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0D1B4C]">{t.cart.empty}</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm"
        >
          {t.cart.continueShopping}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C] mb-8">{t.checkout.title}</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Fields */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-5">
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">{t.checkout.customerInfo}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                  {t.checkout.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                  {t.checkout.phone} *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="010xxxxxxxx"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                  {t.checkout.email}
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                  {t.checkout.governorate} *
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                >
                  {governorateOptions.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                  {t.checkout.city} *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                {t.checkout.address} *
              </label>
              <textarea
                rows={2}
                required
                value={detailedAddress}
                onChange={(e) => setDetailedAddress(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-600 mb-1.5">
                {t.checkout.notes}
              </label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#C8B79E]/35 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-[#0D1B4C]">{t.checkout.paymentMethod}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'COD'
                    ? 'border-[#0D1B4C] bg-[#F8F5EF]'
                    : 'border-[#EEE6D9] hover:border-[#C8B79E]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-[#0D1B4C]"
                />
                <div>
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0D1B4C]">
                    <Banknote className="w-4 h-4 text-[#D99B26]" />
                    <span>{t.checkout.cod}</span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">{t.checkout.codDesc}</p>
                </div>
              </label>

              <label
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'border-[#0D1B4C] bg-[#F8F5EF]'
                    : 'border-[#EEE6D9] hover:border-[#C8B79E]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'BANK_TRANSFER'}
                  onChange={() => setPaymentMethod('BANK_TRANSFER')}
                  className="mt-1 accent-[#0D1B4C]"
                />
                <div>
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0D1B4C]">
                    <Building2 className="w-4 h-4 text-[#D99B26]" />
                    <span>{t.checkout.bankTransfer}</span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">{t.checkout.bankTransferDesc}</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-3xl p-6 border border-[#C8B79E]/35 shadow-sm h-fit space-y-5">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">{t.checkout.orderSummary}</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pe-1">
            {items.map((item) => {
              const name = getLocalizedText(item.product.translations, locale, 'name');
              const unitPrice = Number(
                item.variant?.salePrice ??
                  item.variant?.price ??
                  item.product.salePrice ??
                  item.product.regularPrice
              );
              return (
                <div key={`${item.productId}-${item.variantId}`} className="flex justify-between text-xs gap-3">
                  <span className="text-[#282522] font-medium">
                    {item.quantity} × {name}
                  </span>
                  <span className="font-bold text-[#0D1B4C] shrink-0">
                    {(unitPrice * item.quantity).toLocaleString()} {t.currency}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 text-sm border-t border-[#EEE6D9] pt-4">
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.subtotal}</span>
              <span>{subtotal.toLocaleString()} {t.currency}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t.cart.discount}</span>
                <span>-{discountAmount.toLocaleString()} {t.currency}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.shipping}</span>
              <span>{shippingFee === 0 ? t.cart.freeShipping : `${shippingFee} ${t.currency}`}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-3">
              <span>{t.cart.total}</span>
              <span>{total.toLocaleString()} {t.currency}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
            <span>{submitting ? '...' : t.checkout.placeOrder}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
