import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Banknote, Building2, CreditCard, ShieldCheck, Tag, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch } from '../services/api';
import { getLocalizedText } from '../i18n/translations';
import type { Order } from '../types';

export function CheckoutPage() {
  const { locale, t } = useLanguage();
  const { user, isAdmin } = useAuth();
  const { items, subtotal, couponCode, discountAmount, applyCoupon, removeCoupon, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [governorate, setGovernorate] = useState('');
  const [city, setCity] = useState('');
  const [detailedAddress, setDetailedAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK_TRANSFER' | 'PAYMOB'>('COD');
  const [paymobSubMethod, setPaymobSubMethod] = useState<'CARD' | 'WALLET'>('CARD');
  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: cmsData, isLoading: loadingZones } = useQuery({
    queryKey: ['cms-checkout'],
    queryFn: () =>
      apiFetch<{
        settings?: Record<string, string>;
        shippingZones?: Array<{
          id: number;
          nameEn: string;
          nameAr: string;
          governorate: string;
          cities?: string | null;
          baseFee: number | string;
          freeAbove: number | string | null;
          etaDays: string | null;
          isActive: boolean;
        }>;
      }>('/api/cms'),
  });

  const activeZones = (cmsData?.shippingZones || []).filter((z) => z.isActive);
  const governorateOptions = activeZones.map((z) => z.governorate);

  useEffect(() => {
    if (activeZones.length > 0 && !activeZones.some((z) => z.governorate === governorate)) {
      setGovernorate(activeZones[0].governorate);
    } else if (activeZones.length === 0 && governorate) {
      setGovernorate('');
    }
  }, [activeZones, governorate]);

  const matchedZone =
    activeZones.find((z) => z.governorate.toLowerCase() === governorate.toLowerCase()) ||
    activeZones.find((z) => z.governorate.toLowerCase().includes('other'));
  const hasConfiguredShipping = Boolean(matchedZone);
  const defaultFee = Number(cmsData?.settings?.default_shipping_fee ?? 0);
  const defaultFreeThreshold = Number(cmsData?.settings?.free_shipping_threshold ?? 3000);
  const baseFee = matchedZone ? Number(matchedZone.baseFee) : defaultFee;
  const freeThreshold = matchedZone?.freeAbove ? Number(matchedZone.freeAbove) : defaultFreeThreshold;
  const codEnabled = cmsData?.settings?.cod_enabled !== 'false';
  const bankTransferEnabled = cmsData?.settings?.bank_transfer_enabled !== 'false';
  const paymobReady = cmsData?.settings?.paymob_ready === 'true';
  const paymobCardEnabled = cmsData?.settings?.paymob_card_enabled === 'true';
  const paymobWalletEnabled = cmsData?.settings?.paymob_wallet_enabled === 'true';

  useEffect(() => {
    const isCurrentEnabled =
      (paymentMethod === 'COD' && codEnabled) ||
      (paymentMethod === 'BANK_TRANSFER' && bankTransferEnabled) ||
      (paymentMethod === 'PAYMOB' && paymobReady);
    if (!isCurrentEnabled) {
      if (codEnabled) setPaymentMethod('COD');
      else if (bankTransferEnabled) setPaymentMethod('BANK_TRANSFER');
      else if (paymobReady) setPaymentMethod('PAYMOB');
    }
  }, [paymentMethod, codEnabled, bankTransferEnabled, paymobReady]);

  const codNote =
    locale === 'ar'
      ? cmsData?.settings?.cod_note_ar || t.checkout.codDesc
      : cmsData?.settings?.cod_note_en || t.checkout.codDesc;
  const bankInstructions =
    locale === 'ar'
      ? cmsData?.settings?.bank_instructions_ar || t.checkout.bankTransferDesc
      : cmsData?.settings?.bank_instructions_en || t.checkout.bankTransferDesc;
  const hasBankDetails = Boolean(
    cmsData?.settings?.bank_name ||
      cmsData?.settings?.bank_account_name ||
      cmsData?.settings?.bank_account_number ||
      cmsData?.settings?.bank_iban ||
      cmsData?.settings?.bank_instapay
  );

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = discountedSubtotal >= freeThreshold ? 0 : baseFee;
  const total = discountedSubtotal + shippingFee;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError(null);
    setApplyingCoupon(true);
    try {
      await applyCoupon(code);
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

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
      if (paymentMethod === 'PAYMOB') {
        try {
          const initRes = await apiFetch<{ checkoutUrl: string }>('/api/payments/paymob/initiate', {
            method: 'POST',
            body: JSON.stringify({
              orderNumber: res.order.orderNumber,
              preferredMethod: paymobCardEnabled ? paymobSubMethod : 'WALLET',
            }),
          });
          window.location.assign(initRes.checkoutUrl);
          return;
        } catch (payErr) {
          showToast(
            payErr instanceof Error ? payErr.message : 'Unable to start Paymob checkout',
            'error'
          );
          navigate(`/order-confirmation/${res.order.orderNumber}?payment=failed`, {
            state: { order: res.order },
          });
          return;
        }
      }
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
                  required
                  value={governorate}
                  disabled={activeZones.length === 0}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-sm disabled:opacity-60"
                >
                  {activeZones.length === 0 ? (
                    <option value="">
                      {loadingZones
                        ? locale === 'ar'
                          ? 'جاري تحميل المناطق...'
                          : 'Loading zones...'
                        : locale === 'ar'
                          ? 'لا توجد مناطق شحن متاحة حالياً'
                          : 'No delivery zones available'}
                    </option>
                  ) : (
                    governorateOptions.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))
                  )}
                </select>
                {matchedZone?.cities && (
                  <p className="text-[11px] text-neutral-500 mt-1 truncate" title={matchedZone.cities}>
                    {matchedZone.cities}
                  </p>
                )}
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
              {codEnabled && (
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
                    <p className="text-xs text-neutral-600 mt-1">{codNote}</p>
                  </div>
                </label>
              )}

              {bankTransferEnabled && (
                <div
                  className={`p-4 rounded-2xl border-2 transition-all space-y-2 ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'border-[#0D1B4C] bg-[#F8F5EF]'
                      : 'border-[#EEE6D9] hover:border-[#C8B79E]'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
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
                      <p className="text-xs text-neutral-600 mt-1">{bankInstructions}</p>
                    </div>
                  </label>
                  {paymentMethod === 'BANK_TRANSFER' && hasBankDetails && (
                    <div className="ps-7 pt-1 text-[11px] text-[#0D1B4C] space-y-0.5">
                      {cmsData?.settings?.bank_name && (
                        <p>
                          <span className="font-bold">{locale === 'ar' ? 'البنك:' : 'Bank:'}</span>{' '}
                          {cmsData.settings.bank_name}
                        </p>
                      )}
                      {cmsData?.settings?.bank_account_name && (
                        <p>
                          <span className="font-bold">{locale === 'ar' ? 'الاسم:' : 'Account Name:'}</span>{' '}
                          {cmsData.settings.bank_account_name}
                        </p>
                      )}
                      {cmsData?.settings?.bank_account_number && (
                        <p>
                          <span className="font-bold">{locale === 'ar' ? 'رقم الحساب:' : 'Account No:'}</span>{' '}
                          <span className="font-mono">{cmsData.settings.bank_account_number}</span>
                        </p>
                      )}
                      {cmsData?.settings?.bank_iban && (
                        <p>
                          <span className="font-bold">IBAN:</span>{' '}
                          <span className="font-mono">{cmsData.settings.bank_iban}</span>
                        </p>
                      )}
                      {cmsData?.settings?.bank_instapay && (
                        <p>
                          <span className="font-bold">InstaPay:</span>{' '}
                          <span className="font-mono">{cmsData.settings.bank_instapay}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {paymobReady && (
                <div
                  className={`sm:col-span-2 p-4 rounded-2xl border-2 transition-all space-y-3 ${
                    paymentMethod === 'PAYMOB'
                      ? 'border-[#0D1B4C] bg-[#F8F5EF]'
                      : 'border-[#EEE6D9] hover:border-[#C8B79E]'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'PAYMOB'}
                      onChange={() => setPaymentMethod('PAYMOB')}
                      className="mt-1 accent-[#0D1B4C]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-sm text-[#0D1B4C]">
                          <CreditCard className="w-4 h-4 text-[#D99B26]" />
                          <span>
                            {locale === 'ar' ? 'الدفع الإلكتروني عبر Paymob' : 'Pay Online with Paymob'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-[#D99B26]">
                          {total.toLocaleString()} {t.currency}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 mt-1">
                        {locale === 'ar'
                          ? 'ادفع بأمان عبر بوابة Paymob الموحدة باستخدام البطاقة البنكية أو المحفظة الإلكترونية.'
                          : 'Pay securely via Paymob Unified Checkout.'}
                      </p>
                    </div>
                  </label>

                  {paymentMethod === 'PAYMOB' && (paymobCardEnabled || paymobWalletEnabled) && (
                    <div className="ps-7 flex flex-wrap gap-2">
                      {paymobCardEnabled && (
                        <button
                          type="button"
                          onClick={() => setPaymobSubMethod('CARD')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            paymobSubMethod === 'CARD'
                              ? 'bg-[#0D1B4C] text-white border-[#0D1B4C]'
                              : 'bg-white text-[#0D1B4C] border-[#C8B79E]'
                          }`}
                        >
                          {locale === 'ar' ? 'بطاقة بنكية (Visa / Mastercard)' : 'Bank Card (Visa / Mastercard)'}
                        </button>
                      )}
                      {paymobWalletEnabled && (
                        <button
                          type="button"
                          onClick={() => setPaymobSubMethod('WALLET')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            paymobSubMethod === 'WALLET' || !paymobCardEnabled
                              ? 'bg-[#0D1B4C] text-white border-[#0D1B4C]'
                              : 'bg-white text-[#0D1B4C] border-[#C8B79E]'
                          }`}
                        >
                          {locale === 'ar' ? 'محفظة إلكترونية' : 'Mobile Wallet'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
              {isAdmin && !paymobReady && (
                <div className="sm:col-span-2 p-4 rounded-2xl border border-amber-300 bg-amber-50 text-xs text-amber-900 space-y-1">
                  <p className="font-bold">
                    {locale === 'ar'
                      ? 'تنبيه للمشرف: بوابة Paymob مخفية عن العملاء لعدم اكتمال الإعدادات.'
                      : 'Admin Notice: Paymob is hidden from customers until configuration is complete.'}
                  </p>
                  <p>
                    {locale === 'ar' ? 'الحقول المطلوبة:' : 'Missing:'}{' '}
                    <span className="font-mono font-semibold">
                      {cmsData?.settings?.paymob_missing_fields ||
                        'PAYMOB_SECRET_KEY, PAYMOB_PUBLIC_KEY, PAYMOB_HMAC_SECRET, PAYMOB_CARD_INTEGRATION_ID'}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Summary & Early Coupon Section */}
        <div className="bg-white rounded-3xl p-6 border border-[#C8B79E]/35 shadow-sm h-fit space-y-5">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">{t.checkout.orderSummary}</h2>

          {/* Early Coupon Section (Always visible before completing purchase) */}
          <div className="rounded-2xl bg-[#F8F5EF] border border-[#C8B79E]/45 p-4 space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#0D1B4C]">
              <Tag className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>{locale === 'ar' ? 'هل لديك كود خصم؟' : 'Have a Coupon Code?'}</span>
            </label>
            {couponCode ? (
              <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs">
                <span className="font-bold text-emerald-800">
                  {couponCode} (-{discountAmount.toLocaleString()} {t.currency})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponInput('');
                    setCouponError(null);
                  }}
                  className="text-emerald-700 hover:text-rose-600 p-0.5 cursor-pointer"
                  aria-label="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    if (couponError) setCouponError(null);
                  }}
                  placeholder={locale === 'ar' ? 'أدخل كود الخصم' : 'Enter Coupon Code'}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-[#C8B79E] text-xs font-semibold uppercase focus:outline-none focus:border-[#0D1B4C]"
                />
                <button
                  type="button"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  {applyingCoupon ? '...' : locale === 'ar' ? 'تطبيق' : 'Apply'}
                </button>
              </div>
            )}
            {couponError && <p className="text-[11px] font-semibold text-rose-600">{couponError}</p>}
          </div>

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
            <div className="flex justify-between items-center">
              <span className="text-neutral-600">
                {t.cart.shipping}
                {matchedZone?.etaDays && (
                  <span className="text-[11px] text-neutral-400 ms-1">({matchedZone.etaDays})</span>
                )}
              </span>
              <span>
                {!hasConfiguredShipping
                  ? locale === 'ar'
                    ? 'غير متاح لهذه المنطقة'
                    : 'Unavailable'
                  : shippingFee === 0
                    ? t.cart.freeShipping
                    : `${shippingFee.toLocaleString()} ${t.currency}`}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-3">
              <span>{t.cart.total}</span>
              <span>{total.toLocaleString()} {t.currency}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !hasConfiguredShipping || (!codEnabled && !bankTransferEnabled && !paymobReady)}
            className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] disabled:bg-neutral-400 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
            <span>
              {submitting
                ? '...'
                : paymentMethod === 'PAYMOB'
                  ? locale === 'ar'
                    ? 'ادفع الآن'
                    : 'Pay Now'
                  : t.checkout.placeOrder}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
