import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CartItemLocal, Product, ProductVariant } from '../types';
import { apiFetch } from '../services/api';
import { useToast } from './ToastContext';
import { useLanguage } from './LanguageContext';

interface CartContextValue {
  items: CartItemLocal[];
  itemCount: number;
  subtotal: number;
  couponCode: string;
  discountAmount: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, variant: ProductVariant | null, quantity?: number) => Promise<boolean>;
  updateQuantity: (productId: number, variantId: number | null, quantity: number) => Promise<void>;
  removeItem: (productId: number, variantId: number | null) => Promise<void>;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const { t, locale } = useLanguage();

  const [items, setItems] = useState<CartItemLocal[]>(() => {
    try {
      const saved = localStorage.getItem('hs_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [couponCode, setCouponCode] = useState<string>(() => localStorage.getItem('hs_coupon') || '');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  useEffect(() => {
    localStorage.setItem('hs_cart', JSON.stringify(items));
  }, [items]);

  const subtotal = items.reduce((sum, item) => {
    const unitPrice = Number(
      item.variant?.salePrice ?? item.variant?.price ?? item.product.salePrice ?? item.product.regularPrice
    );
    return sum + unitPrice * item.quantity;
  }, 0);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const addItem = async (product: Product, variant: ProductVariant | null, quantity = 1) => {
    const chosenVariant = variant || product.variants?.find((v) => v.isDefault) || product.variants?.[0] || null;
    const maxStock = chosenVariant?.stockQuantity ?? 99;

    const existing = items.find(
      (i) => i.productId === product.id && i.variantId === (chosenVariant?.id ?? null)
    );
    const nextQty = (existing?.quantity || 0) + quantity;

    if (nextQty > maxStock) {
      showToast(t.cart.stockLimit, 'error');
      return false;
    }

    setItems((prev) => {
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.variantId === (chosenVariant?.id ?? null)
            ? { ...i, quantity: nextQty }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: chosenVariant?.id ?? null,
          quantity,
          product,
          variant: chosenVariant,
        },
      ];
    });

    // Sync to backend cart if available
    try {
      await apiFetch('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          variantId: chosenVariant?.id ?? null,
          quantity,
        }),
      });
    } catch {
      // Local cart remains functional if DB is not connected yet
    }

    showToast(
      locale === 'ar' ? 'تمت إضافة المنتج إلى السلة' : 'Added to your shopping cart',
      'success'
    );
    setIsDrawerOpen(true);
    return true;
  };

  const updateQuantity = async (productId: number, variantId: number | null, quantity: number) => {
    if (quantity < 1) return;
    const target = items.find((i) => i.productId === productId && i.variantId === variantId);
    const maxStock = target?.variant?.stockQuantity ?? 99;
    if (quantity > maxStock) {
      showToast(t.cart.stockLimit, 'error');
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.variantId === variantId ? { ...i, quantity } : i
      )
    );
  };

  const removeItem = async (productId: number, variantId: number | null) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
    );
  };

  const clearCart = () => {
    setItems([]);
    setCouponCode('');
    setDiscountAmount(0);
    localStorage.removeItem('hs_cart');
    localStorage.removeItem('hs_coupon');
  };

  const applyCoupon = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    const res = await apiFetch<{ valid: boolean; coupon: { code: string; discountAmount: number } }>(
      '/api/coupons/validate',
      {
        method: 'POST',
        body: JSON.stringify({ code: clean, subtotal }),
      }
    );
    setCouponCode(res.coupon.code);
    setDiscountAmount(res.coupon.discountAmount);
    localStorage.setItem('hs_coupon', res.coupon.code);
    showToast(
      locale === 'ar'
        ? `تم تطبيق كود الخصم ${res.coupon.code}`
        : `Coupon ${res.coupon.code} applied!`,
      'success'
    );
  };

  const removeCoupon = () => {
    setCouponCode('');
    setDiscountAmount(0);
    localStorage.removeItem('hs_coupon');
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        couponCode,
        discountAmount,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
