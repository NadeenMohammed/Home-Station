import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedText } from '../i18n/translations';
import { useToast } from '../contexts/ToastContext';

export function CartPage() {
  const { locale, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    items,
    subtotal,
    couponCode,
    discountAmount,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [codeInput, setCodeInput] = useState(couponCode);
  const [applying, setApplying] = useState(false);

  const freeThreshold = 3000;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = subtotal === 0 ? 0 : discountedSubtotal >= freeThreshold ? 0 : 65;
  const total = discountedSubtotal + shippingFee;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setApplying(true);
    try {
      await applyCoupon(codeInput);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 rounded-full bg-[#EEE6D9] text-[#0D1B4C] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-9 h-9" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0D1B4C]">{t.cart.title}</h1>
        <p className="text-neutral-600">{t.cart.empty}</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#0D1B4C] text-white font-bold text-sm hover:bg-[#091338]"
        >
          <span>{t.cart.continueShopping}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1B4C] mb-8">{t.cart.title}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const name = getLocalizedText(item.product.translations, locale, 'name');
            const img = item.product.images?.[0]?.url || '/images/products/bedsheet-set.jpg';
            const unitPrice = Number(
              item.variant?.salePrice ??
                item.variant?.price ??
                item.product.salePrice ??
                item.product.regularPrice
            );
            const variantLabel = item.variant
              ? [item.variant.size, locale === 'ar' ? item.variant.colorNameAr : item.variant.colorNameEn]
                  .filter(Boolean)
                  .join(' / ')
              : '';

            return (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-[#C8B79E]/35 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-sm"
              >
                <img
                  src={img}
                  alt={name}
                  className="w-24 h-24 rounded-xl object-cover bg-[#F8F5EF] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="font-bold text-base text-[#0D1B4C] hover:text-[#D99B26] line-clamp-1"
                  >
                    {name}
                  </Link>
                  {variantLabel && <p className="text-xs text-neutral-500 mt-0.5">{variantLabel}</p>}
                  <p className="text-sm font-bold text-[#0D1B4C] mt-2">
                    {unitPrice.toLocaleString()} {t.currency}
                  </p>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center">
                  <div className="flex items-center border border-[#C8B79E] rounded-xl overflow-hidden bg-[#F8F5EF]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                      className="px-3 py-1.5 font-bold hover:bg-[#EEE6D9]"
                    >
                      -
                    </button>
                    <span className="px-3 py-1.5 text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                      className="px-3 py-1.5 font-bold hover:bg-[#EEE6D9]"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.variantId)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                    aria-label={t.cart.remove}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-3xl p-6 border border-[#C8B79E]/35 shadow-sm h-fit space-y-5">
          <h2 className="text-lg font-extrabold text-[#0D1B4C]">{t.checkout.orderSummary}</h2>

          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={t.cart.couponPlaceholder}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F8F5EF] border border-[#C8B79E] text-xs font-semibold uppercase"
            />
            <button
              type="submit"
              disabled={applying}
              className="px-4 py-2.5 rounded-xl bg-[#0D1B4C] text-white text-xs font-bold hover:bg-[#091338]"
            >
              {t.cart.applyCoupon}
            </button>
          </form>

          {couponCode && (
            <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 px-3 py-2 rounded-xl">
              <span>Code: <strong>{couponCode}</strong></span>
              <button type="button" onClick={removeCoupon} className="underline font-semibold">
                {t.cart.remove}
              </button>
            </div>
          )}

          <div className="space-y-2.5 text-sm border-t border-[#EEE6D9] pt-4">
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.subtotal}</span>
              <span className="font-semibold">{subtotal.toLocaleString()} {t.currency}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t.cart.discount}</span>
                <span>-{discountAmount.toLocaleString()} {t.currency}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">{t.cart.shipping}</span>
              <span className="font-semibold">
                {shippingFee === 0 ? t.cart.freeShipping : `${shippingFee} ${t.currency}`}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-[#0D1B4C] border-t border-[#EEE6D9] pt-3">
              <span>{t.cart.total}</span>
              <span>{total.toLocaleString()} {t.currency}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3.5 rounded-xl bg-[#0D1B4C] hover:bg-[#091338] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
          >
            <span>{t.cart.proceedCheckout}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>

          <Link
            to="/shop"
            className="block text-center text-xs font-semibold text-[#0D1B4C] hover:underline"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}
