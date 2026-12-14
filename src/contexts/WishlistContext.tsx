import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Product } from '../types';
import { useToast } from './ToastContext';
import { useLanguage } from './LanguageContext';

interface WishlistContextValue {
  items: Product[];
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (product: Product) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const { locale } = useLanguage();
  const [items, setItems] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('hs_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('hs_wishlist', JSON.stringify(items));
  }, [items]);

  const isWishlisted = (productId: number) => items.some((p) => p.id === productId);

  const toggleWishlist = (product: Product) => {
    setItems((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        showToast(locale === 'ar' ? 'تمت الإزالة من المفضلة' : 'Removed from wishlist', 'info');
        return prev.filter((p) => p.id !== product.id);
      }
      showToast(locale === 'ar' ? 'تمت الإضافة إلى المفضلة' : 'Saved to wishlist', 'success');
      return [product, ...prev];
    });
  };

  return (
    <WishlistContext.Provider value={{ items, isWishlisted, toggleWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
